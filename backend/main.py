import json
import os
import secrets
import sqlite3
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional, Tuple

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from database import get_connection, get_seat_labels, hash_password, init_db, verify_password
from schemas import (
    AdminBusCreateRequest,
    AdminBusUpdateRequest,
    AdminMessageItem,
    AdminOfferCreateRequest,
    AdminOverviewResponse,
    AdminUserItem,
    AuthResponse,
    BookingCreateRequest,
    BookingResponse,
    BusDetail,
    BusSummary,
    ContactCreateRequest,
    ContactResponse,
    HealthResponse,
    OfferResponse,
    PriceCalculateRequest,
    PriceCalculateResponse,
    PromoValidateRequest,
    PromoValidateResponse,
    RevenueByTypeItem,
    SeatInfo,
    SeatsResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)

SERVICE_FEE_PER_SEAT = 20.0
SESSION_TTL_DAYS = 7


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Online Bus Ticket Booking API",
    description="FastAPI + SQLite backend with User Auth, Admin Dashboard, Live Seat Booking, and Dynamic Pricing.",
    version="2.0.0",
    lifespan=lifespan,
)

cors_origins_raw = os.getenv(
    "CORS_ORIGINS",
    "https://bus-travels-project.vercel.app,http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173",
)
cors_origins = [
    origin.strip().rstrip("/")
    for origin in cors_origins_raw.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip()
    return None


def _row_to_user(row: sqlite3.Row) -> UserResponse:
    return UserResponse(
        id=row["id"],
        name=row["name"],
        email=row["email"],
        phone=row["phone"] or "",
        role=row["role"],
        is_active=bool(row["is_active"]),
        created_at=row["created_at"],
    )


def _create_session(conn: sqlite3.Connection, user_id: int) -> str:
    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=SESSION_TTL_DAYS)
    token = secrets.token_urlsafe(32)
    conn.execute(
        """
        INSERT INTO sessions (token, user_id, expires_at, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (token, user_id, expires.isoformat(), now.isoformat()),
    )
    return token


def _lookup_session_user(token: Optional[str]) -> Optional[sqlite3.Row]:
    if not token:
        return None
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT u.*, s.expires_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ?
            """,
            (token,),
        ).fetchone()
        if not row:
            return None
        expires_at = datetime.fromisoformat(row["expires_at"])
        if expires_at < datetime.now(timezone.utc):
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            return None
        if not row["is_active"]:
            return None
        return row
    finally:
        conn.close()


def get_optional_user(
    authorization: Optional[str] = Header(default=None),
) -> Optional[UserResponse]:
    token = _extract_bearer_token(authorization)
    row = _lookup_session_user(token)
    return _row_to_user(row) if row else None


def get_current_user(
    authorization: Optional[str] = Header(default=None),
) -> UserResponse:
    token = _extract_bearer_token(authorization)
    row = _lookup_session_user(token)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    return _row_to_user(row)


def require_admin(current_user: UserResponse = Depends(get_current_user)) -> UserResponse:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return current_user


def _normalize_date(travel_date: Optional[str]) -> str:
    if not travel_date:
        return date.today().isoformat()
    try:
        date.fromisoformat(travel_date)
        return travel_date
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="travel_date must be in YYYY-MM-DD format",
        ) from exc


def _get_booked_seats(conn: sqlite3.Connection, bus_id: int, travel_date: str) -> List[str]:
    rows = conn.execute(
        """
        SELECT seat_number
        FROM booked_seats
        WHERE bus_id = ? AND travel_date = ? AND status = 'confirmed'
        ORDER BY seat_number
        """,
        (bus_id, travel_date),
    ).fetchall()
    return [row["seat_number"] for row in rows]


def _evaluate_promo(
    conn: sqlite3.Connection, code: Optional[str], subtotal: float
) -> Tuple[bool, Optional[str], float, Optional[str]]:
    if not code or not code.strip():
        return False, None, 0.0, None
    normalized = code.strip().upper()
    offer = conn.execute(
        """
        SELECT code, discount_percent, max_discount, min_amount, is_active
        FROM offers
        WHERE UPPER(code) = ?
        """,
        (normalized,),
    ).fetchone()
    if not offer or not offer["is_active"]:
        return False, None, 0.0, f"Promo code '{normalized}' is invalid or inactive."
    if subtotal < offer["min_amount"]:
        return (
            False,
            None,
            0.0,
            f"Minimum fare of Rs {offer['min_amount']:.0f} required for {offer['code']}.",
        )
    raw_discount = subtotal * (offer["discount_percent"] / 100.0)
    discount = round(min(raw_discount, offer["max_discount"]), 2)
    return (
        True,
        offer["code"],
        discount,
        f"Applied {offer['code']}: saved Rs {discount:.0f}.",
    )


def _generate_booking_ref(conn: sqlite3.Connection) -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(10):
        ref = "BTB-" + "".join(secrets.choice(alphabet) for _ in range(6))
        exists = conn.execute(
            "SELECT 1 FROM bookings WHERE booking_ref = ?", (ref,)
        ).fetchone()
        if not exists:
            return ref
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not generate unique booking reference",
    )


def _serialize_booking(conn: sqlite3.Connection, row: sqlite3.Row) -> BookingResponse:
    seat_rows = conn.execute(
        "SELECT seat_number FROM booked_seats WHERE booking_id = ? ORDER BY seat_number",
        (row["id"],),
    ).fetchall()
    return BookingResponse(
        id=row["id"],
        booking_ref=row["booking_ref"],
        bus_id=row["bus_id"],
        bus_name=row["bus_name"],
        bus_number=row["bus_number"],
        bus_type=row["bus_type"],
        operator=row["operator"],
        origin=row["origin"],
        destination=row["destination"],
        departure_time=row["departure_time"],
        arrival_time=row["arrival_time"],
        duration=row["duration"],
        travel_date=row["travel_date"],
        seats=[s["seat_number"] for s in seat_rows],
        passenger_name=row["passenger_name"],
        passenger_email=row["passenger_email"],
        passenger_phone=row["passenger_phone"],
        pickup_point=row["pickup_point"],
        drop_point=row["drop_point"],
        base_price=row["base_price"],
        subtotal=row["subtotal"],
        discount_amount=row["discount_amount"],
        service_fee=row["service_fee"],
        total_price=row["total_price"],
        promo_code=row["promo_code"],
        status=row["status"],
        created_at=row["created_at"],
    )


def _cancel_booking_record(conn: sqlite3.Connection, booking_ref: str) -> BookingResponse:
    conn.execute("BEGIN IMMEDIATE")
    existing = conn.execute(
        "SELECT id, status FROM bookings WHERE UPPER(booking_ref) = UPPER(?)",
        (booking_ref.strip(),),
    ).fetchone()
    if not existing:
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found"
        )
    if existing["status"] == "cancelled":
        conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled",
        )

    conn.execute(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ?",
        (existing["id"],),
    )
    conn.execute(
        "UPDATE booked_seats SET status = 'cancelled' WHERE booking_id = ?",
        (existing["id"],),
    )
    conn.commit()

    row = conn.execute(
        """
        SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
               bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
        FROM bookings b
        JOIN buses bs ON bs.id = b.bus_id
        WHERE b.id = ?
        """,
        (existing["id"],),
    ).fetchone()
    return _serialize_booking(conn, row)


# ─────────────────────────────────────────────
# System & Auth Endpoints
# ─────────────────────────────────────────────

@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health_check():
    conn = get_connection()
    try:
        buses_count = conn.execute("SELECT COUNT(*) FROM buses").fetchone()[0]
        bookings_count = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE status = 'confirmed'"
        ).fetchone()[0]
        users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        return HealthResponse(
            status="ok",
            database="sqlite",
            buses_count=buses_count,
            active_bookings_count=bookings_count,
            users_count=users_count,
            timestamp=datetime.now(timezone.utc).isoformat(),
        )
    finally:
        conn.close()


@app.post(
    "/api/auth/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Auth"],
)
def register_user(payload: UserRegisterRequest):
    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (payload.email,)
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        now_iso = datetime.now(timezone.utc).isoformat()
        cur = conn.execute(
            """
            INSERT INTO users (name, email, phone, password_hash, role, is_active, created_at)
            VALUES (?, ?, ?, ?, 'user', 1, ?)
            """,
            (
                payload.name.strip(),
                payload.email.strip().lower(),
                (payload.phone or "").strip(),
                hash_password(payload.password),
                now_iso,
            ),
        )
        user_id = cur.lastrowid

        # Attach any previous guest bookings made with the same email
        conn.execute(
            """
            UPDATE bookings
            SET user_id = ?
            WHERE LOWER(passenger_email) = LOWER(?) AND user_id IS NULL
            """,
            (user_id, payload.email),
        )

        token = _create_session(conn, user_id)
        conn.commit()
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return AuthResponse(token=token, user=_row_to_user(user_row))
    finally:
        conn.close()


def _authenticate_user(email: str, password: str, require_admin_role: bool = False) -> AuthResponse:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        if not row["is_active"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account has been suspended. Please contact support.",
            )
        if require_admin_role and row["role"] != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account does not have administrator privileges.",
            )

        token = _create_session(conn, row["id"])
        conn.commit()
        return AuthResponse(token=token, user=_row_to_user(row))
    finally:
        conn.close()


@app.post("/api/auth/login", response_model=AuthResponse, tags=["Auth"])
def login_user(payload: UserLoginRequest):
    return _authenticate_user(payload.email, payload.password, require_admin_role=False)


@app.post("/api/auth/admin/login", response_model=AuthResponse, tags=["Auth"])
def login_admin(payload: UserLoginRequest):
    return _authenticate_user(payload.email, payload.password, require_admin_role=True)


@app.post("/api/auth/logout", tags=["Auth"])
def logout_user(authorization: Optional[str] = Header(default=None)):
    token = _extract_bearer_token(authorization)
    if token:
        conn = get_connection()
        try:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
        finally:
            conn.close()
    return {"message": "Signed out successfully."}


@app.get("/api/auth/me", response_model=UserResponse, tags=["Auth"])
def get_me(current_user: UserResponse = Depends(get_current_user)):
    return current_user


@app.get("/api/user/bookings", response_model=List[BookingResponse], tags=["User"])
def get_my_bookings(current_user: UserResponse = Depends(get_current_user)):
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            WHERE b.user_id = ? OR LOWER(b.passenger_email) = LOWER(?)
            ORDER BY b.created_at DESC
            """,
            (current_user.id, current_user.email),
        ).fetchall()
        return [_serialize_booking(conn, row) for row in rows]
    finally:
        conn.close()


# ─────────────────────────────────────────────
# Public Bus, Offer, Booking & Support Endpoints
# ─────────────────────────────────────────────

@app.get("/api/locations", tags=["Buses"])
def get_locations():
    conn = get_connection()
    try:
        origins = [
            r[0]
            for r in conn.execute(
                "SELECT DISTINCT origin FROM buses ORDER BY origin"
            ).fetchall()
        ]
        destinations = [
            r[0]
            for r in conn.execute(
                "SELECT DISTINCT destination FROM buses ORDER BY destination"
            ).fetchall()
        ]
        bus_types = [
            r[0]
            for r in conn.execute(
                "SELECT DISTINCT bus_type FROM buses ORDER BY bus_type"
            ).fetchall()
        ]
        return {
            "origins": origins,
            "destinations": destinations,
            "bus_types": bus_types,
        }
    finally:
        conn.close()


@app.get("/api/buses", response_model=List[BusSummary], tags=["Buses"])
def list_buses(
    origin: Optional[str] = Query(default=None),
    destination: Optional[str] = Query(default=None),
    bus_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    max_price: Optional[float] = Query(default=None, ge=0),
    travel_date: Optional[str] = Query(default=None),
    sort: Optional[str] = Query(default="rating"),
):
    date_str = _normalize_date(travel_date)
    clauses: List[str] = []
    params: List[object] = []

    if origin and origin.strip():
        clauses.append("LOWER(origin) = LOWER(?)")
        params.append(origin.strip())
    if destination and destination.strip():
        clauses.append("LOWER(destination) = LOWER(?)")
        params.append(destination.strip())
    if bus_type and bus_type.strip() and bus_type.lower() != "all":
        clauses.append("LOWER(bus_type) = LOWER(?)")
        params.append(bus_type.strip())
    if max_price is not None:
        clauses.append("price <= ?")
        params.append(max_price)
    if search and search.strip():
        pattern = f"%{search.strip().lower()}%"
        clauses.append(
            "(LOWER(name) LIKE ? OR LOWER(operator) LIKE ? OR LOWER(origin) LIKE ? OR LOWER(destination) LIKE ? OR LOWER(bus_type) LIKE ?)"
        )
        params.extend([pattern, pattern, pattern, pattern, pattern])

    where_sql = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    order_map = {
        "price_asc": "price ASC",
        "price_desc": "price DESC",
        "rating": "rating DESC, price ASC",
    }
    order_sql = order_map.get(sort or "rating", "rating DESC, price ASC")

    conn = get_connection()
    try:
        rows = conn.execute(
            f"SELECT * FROM buses {where_sql} ORDER BY {order_sql}",
            params,
        ).fetchall()
        results: List[BusSummary] = []
        for row in rows:
            booked = _get_booked_seats(conn, row["id"], date_str)
            available = max(0, row["total_seats"] - len(booked))
            results.append(
                BusSummary(
                    id=row["id"],
                    name=row["name"],
                    bus_number=row["bus_number"],
                    bus_type=row["bus_type"],
                    operator=row["operator"],
                    origin=row["origin"],
                    destination=row["destination"],
                    departure_time=row["departure_time"],
                    arrival_time=row["arrival_time"],
                    duration=row["duration"],
                    price=row["price"],
                    total_seats=row["total_seats"],
                    available_seats=available,
                    amenities=json.loads(row["amenities"]),
                    rating=row["rating"],
                    image_key=row["image_key"],
                    travel_date=date_str,
                )
            )
        return results
    finally:
        conn.close()


@app.get("/api/buses/{bus_id}", response_model=BusDetail, tags=["Buses"])
def get_bus_detail(bus_id: int, travel_date: Optional[str] = Query(default=None)):
    date_str = _normalize_date(travel_date)
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM buses WHERE id = ?", (bus_id,)).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )
        booked_set = set(_get_booked_seats(conn, bus_id, date_str))
        labels = get_seat_labels(row["total_seats"])
        seats = [
            SeatInfo(
                seat_number=label,
                status="booked" if label in booked_set else "available",
            )
            for label in labels
        ]
        return BusDetail(
            id=row["id"],
            name=row["name"],
            bus_number=row["bus_number"],
            bus_type=row["bus_type"],
            operator=row["operator"],
            origin=row["origin"],
            destination=row["destination"],
            departure_time=row["departure_time"],
            arrival_time=row["arrival_time"],
            duration=row["duration"],
            price=row["price"],
            total_seats=row["total_seats"],
            available_seats=max(0, len(labels) - len(booked_set)),
            amenities=json.loads(row["amenities"]),
            pickup_points=json.loads(row["pickup_points"]),
            drop_points=json.loads(row["drop_points"]),
            rating=row["rating"],
            image_key=row["image_key"],
            travel_date=date_str,
            seats=seats,
        )
    finally:
        conn.close()


@app.get("/api/buses/{bus_id}/seats", response_model=SeatsResponse, tags=["Seats"])
def get_bus_seats(bus_id: int, travel_date: Optional[str] = Query(default=None)):
    date_str = _normalize_date(travel_date)
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT id, total_seats FROM buses WHERE id = ?", (bus_id,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )
        booked = _get_booked_seats(conn, bus_id, date_str)
        booked_set = set(booked)
        labels = get_seat_labels(row["total_seats"])
        return SeatsResponse(
            bus_id=bus_id,
            travel_date=date_str,
            total_seats=row["total_seats"],
            available_seats=max(0, len(labels) - len(booked_set)),
            booked_seats=booked,
            seats=[
                SeatInfo(
                    seat_number=label,
                    status="booked" if label in booked_set else "available",
                )
                for label in labels
            ],
            updated_at=datetime.now(timezone.utc).isoformat(),
        )
    finally:
        conn.close()


@app.get("/api/offers", response_model=List[OfferResponse], tags=["Offers"])
def list_offers():
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, code, title, description, discount_percent, max_discount, min_amount, is_active
            FROM offers
            WHERE is_active = 1
            ORDER BY discount_percent DESC
            """
        ).fetchall()
        return [
            OfferResponse(**{**dict(row), "is_active": bool(row["is_active"])})
            for row in rows
        ]
    finally:
        conn.close()


@app.post("/api/offers/validate", response_model=PromoValidateResponse, tags=["Offers"])
def validate_offer(payload: PromoValidateRequest):
    conn = get_connection()
    try:
        valid, code, discount, msg = _evaluate_promo(
            conn, payload.code, payload.subtotal
        )
        return PromoValidateResponse(
            valid=valid,
            code=code,
            discount_amount=discount,
            message=msg or "Enter a promo code.",
        )
    finally:
        conn.close()


@app.post("/api/price/calculate", response_model=PriceCalculateResponse, tags=["Pricing"])
def calculate_price(payload: PriceCalculateRequest):
    conn = get_connection()
    try:
        bus = conn.execute(
            "SELECT id, price, total_seats FROM buses WHERE id = ?", (payload.bus_id,)
        ).fetchone()
        if not bus:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )
        valid_labels = set(get_seat_labels(bus["total_seats"]))
        unique_seats = list(dict.fromkeys(s.strip().upper() for s in payload.seats if s.strip()))
        invalid = [s for s in unique_seats if s not in valid_labels]
        if invalid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid seat numbers: {', '.join(invalid)}",
            )

        seat_count = len(unique_seats)
        base_price = float(bus["price"])
        subtotal = round(base_price * seat_count, 2)
        service_fee = round(SERVICE_FEE_PER_SEAT * seat_count, 2)

        promo_valid, applied_code, discount, promo_msg = (
            _evaluate_promo(conn, payload.promo_code, subtotal)
            if payload.promo_code
            else (False, None, 0.0, None)
        )
        total = round(max(0.0, subtotal - discount + service_fee), 2)
        return PriceCalculateResponse(
            bus_id=payload.bus_id,
            seat_count=seat_count,
            base_price=base_price,
            subtotal=subtotal,
            discount_amount=discount if promo_valid else 0.0,
            service_fee=service_fee,
            total_price=total,
            promo_applied=applied_code if promo_valid else None,
            promo_message=promo_msg,
        )
    finally:
        conn.close()


@app.post(
    "/api/bookings",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Bookings"],
)
def create_booking(
    payload: BookingCreateRequest,
    optional_user: Optional[UserResponse] = Depends(get_optional_user),
):
    conn = get_connection()
    try:
        conn.execute("BEGIN IMMEDIATE")
        bus = conn.execute(
            "SELECT * FROM buses WHERE id = ?", (payload.bus_id,)
        ).fetchone()
        if not bus:
            conn.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )

        valid_labels = set(get_seat_labels(bus["total_seats"]))
        invalid_seats = [s for s in payload.seats if s not in valid_labels]
        if invalid_seats:
            conn.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid seat numbers: {', '.join(invalid_seats)}",
            )

        already_booked = set(_get_booked_seats(conn, payload.bus_id, payload.travel_date))
        conflicts = [s for s in payload.seats if s in already_booked]
        if conflicts:
            conn.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Seats already booked: {', '.join(sorted(conflicts))}. Please refresh and pick different seats.",
            )

        base_price = float(bus["price"])
        subtotal = round(base_price * len(payload.seats), 2)
        service_fee = round(SERVICE_FEE_PER_SEAT * len(payload.seats), 2)
        promo_valid, applied_code, discount, _ = _evaluate_promo(
            conn, payload.promo_code, subtotal
        )
        applied_discount = discount if promo_valid else 0.0
        total_price = round(max(0.0, subtotal - applied_discount + service_fee), 2)

        booking_ref = _generate_booking_ref(conn)
        created_at = datetime.now(timezone.utc).isoformat()
        user_id = optional_user.id if optional_user else None

        cur = conn.execute(
            """
            INSERT INTO bookings (
                booking_ref, bus_id, user_id, travel_date, passenger_name, passenger_email,
                passenger_phone, pickup_point, drop_point, base_price, subtotal,
                discount_amount, service_fee, total_price, promo_code, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
            """,
            (
                booking_ref,
                payload.bus_id,
                user_id,
                payload.travel_date,
                payload.passenger_name.strip(),
                payload.passenger_email.strip().lower(),
                payload.passenger_phone.strip(),
                payload.pickup_point.strip(),
                payload.drop_point.strip(),
                base_price,
                subtotal,
                applied_discount,
                service_fee,
                total_price,
                applied_code if promo_valid else None,
                created_at,
            ),
        )
        booking_id = cur.lastrowid

        try:
            conn.executemany(
                """
                INSERT INTO booked_seats (booking_id, bus_id, travel_date, seat_number, status)
                VALUES (?, ?, ?, ?, 'confirmed')
                """,
                [
                    (booking_id, payload.bus_id, payload.travel_date, seat)
                    for seat in payload.seats
                ],
            )
        except sqlite3.IntegrityError as exc:
            conn.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="One or more selected seats were just booked by another user.",
            ) from exc

        conn.commit()

        row = conn.execute(
            """
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            WHERE b.id = ?
            """,
            (booking_id,),
        ).fetchone()
        return _serialize_booking(conn, row)
    except HTTPException:
        raise
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


@app.get("/api/bookings", response_model=List[BookingResponse], tags=["Bookings"])
def lookup_bookings(
    email: Optional[str] = Query(default=None),
    booking_ref: Optional[str] = Query(default=None),
):
    if not email and not booking_ref:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either 'email' or 'booking_ref' to look up tickets.",
        )

    clauses: List[str] = []
    params: List[str] = []
    if booking_ref and booking_ref.strip():
        clauses.append("UPPER(b.booking_ref) = UPPER(?)")
        params.append(booking_ref.strip())
    if email and email.strip():
        clauses.append("LOWER(b.passenger_email) = LOWER(?)")
        params.append(email.strip())

    where_sql = " AND ".join(clauses)
    conn = get_connection()
    try:
        rows = conn.execute(
            f"""
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            WHERE {where_sql}
            ORDER BY b.created_at DESC
            """,
            params,
        ).fetchall()
        return [_serialize_booking(conn, row) for row in rows]
    finally:
        conn.close()


@app.get("/api/bookings/{booking_ref}", response_model=BookingResponse, tags=["Bookings"])
def get_booking(booking_ref: str):
    conn = get_connection()
    try:
        row = conn.execute(
            """
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            WHERE UPPER(b.booking_ref) = UPPER(?)
            """,
            (booking_ref.strip(),),
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found"
            )
        return _serialize_booking(conn, row)
    finally:
        conn.close()


@app.post(
    "/api/bookings/{booking_ref}/cancel",
    response_model=BookingResponse,
    tags=["Bookings"],
)
def cancel_booking(booking_ref: str):
    conn = get_connection()
    try:
        return _cancel_booking_record(conn, booking_ref)
    finally:
        conn.close()


@app.post(
    "/api/contact",
    response_model=ContactResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Support"],
)
def submit_contact(payload: ContactCreateRequest):
    conn = get_connection()
    try:
        created_at = datetime.now(timezone.utc).isoformat()
        cur = conn.execute(
            """
            INSERT INTO contact_messages (name, email, phone, message, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.name.strip(),
                payload.email.strip().lower(),
                (payload.phone or "").strip(),
                payload.message.strip(),
                created_at,
            ),
        )
        conn.commit()
        return ContactResponse(
            id=cur.lastrowid,
            message="Thank you! Our support team has received your message.",
            created_at=created_at,
        )
    finally:
        conn.close()


# ─────────────────────────────────────────────
# Admin Dashboard Endpoints (Admin Role Only)
# ─────────────────────────────────────────────

@app.get("/api/admin/overview", response_model=AdminOverviewResponse, tags=["Admin"])
def admin_overview(_: UserResponse = Depends(require_admin)):
    conn = get_connection()
    try:
        today_str = date.today().isoformat()
        total_revenue = conn.execute(
            "SELECT COALESCE(SUM(total_price), 0) FROM bookings WHERE status = 'confirmed'"
        ).fetchone()[0]
        total_bookings = conn.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        confirmed_bookings = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE status = 'confirmed'"
        ).fetchone()[0]
        cancelled_bookings = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE status = 'cancelled'"
        ).fetchone()[0]
        today_bookings = conn.execute(
            "SELECT COUNT(*) FROM bookings WHERE travel_date = ? AND status = 'confirmed'",
            (today_str,),
        ).fetchone()[0]
        total_buses = conn.execute("SELECT COUNT(*) FROM buses").fetchone()[0]
        total_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        active_offers = conn.execute(
            "SELECT COUNT(*) FROM offers WHERE is_active = 1"
        ).fetchone()[0]
        total_messages = conn.execute(
            "SELECT COUNT(*) FROM contact_messages"
        ).fetchone()[0]

        rev_rows = conn.execute(
            """
            SELECT bs.bus_type,
                   COUNT(b.id) AS bookings,
                   COALESCE(SUM(b.total_price), 0) AS revenue
            FROM buses bs
            LEFT JOIN bookings b ON b.bus_id = bs.id AND b.status = 'confirmed'
            GROUP BY bs.bus_type
            ORDER BY revenue DESC
            """
        ).fetchall()

        recent_rows = conn.execute(
            """
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            ORDER BY b.created_at DESC
            LIMIT 8
            """
        ).fetchall()

        return AdminOverviewResponse(
            total_revenue=round(float(total_revenue), 2),
            total_bookings=total_bookings,
            confirmed_bookings=confirmed_bookings,
            cancelled_bookings=cancelled_bookings,
            total_buses=total_buses,
            total_users=total_users,
            active_offers=active_offers,
            total_messages=total_messages,
            today_bookings=today_bookings,
            revenue_by_type=[
                RevenueByTypeItem(
                    bus_type=r["bus_type"],
                    bookings=r["bookings"],
                    revenue=round(float(r["revenue"]), 2),
                )
                for r in rev_rows
            ],
            recent_bookings=[_serialize_booking(conn, r) for r in recent_rows],
        )
    finally:
        conn.close()


@app.get("/api/admin/bookings", response_model=List[BookingResponse], tags=["Admin"])
def admin_list_bookings(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    _: UserResponse = Depends(require_admin),
):
    clauses: List[str] = []
    params: List[str] = []
    if status_filter and status_filter in ("confirmed", "cancelled"):
        clauses.append("b.status = ?")
        params.append(status_filter)
    if search and search.strip():
        pattern = f"%{search.strip().lower()}%"
        clauses.append(
            "(LOWER(b.booking_ref) LIKE ? OR LOWER(b.passenger_name) LIKE ? OR LOWER(b.passenger_email) LIKE ? OR LOWER(bs.name) LIKE ?)"
        )
        params.extend([pattern, pattern, pattern, pattern])

    where_sql = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    conn = get_connection()
    try:
        rows = conn.execute(
            f"""
            SELECT b.*, bs.name AS bus_name, bs.bus_number, bs.bus_type, bs.operator,
                   bs.origin, bs.destination, bs.departure_time, bs.arrival_time, bs.duration
            FROM bookings b
            JOIN buses bs ON bs.id = b.bus_id
            {where_sql}
            ORDER BY b.created_at DESC
            """,
            params,
        ).fetchall()
        return [_serialize_booking(conn, r) for r in rows]
    finally:
        conn.close()


@app.post(
    "/api/admin/bookings/{booking_ref}/cancel",
    response_model=BookingResponse,
    tags=["Admin"],
)
def admin_cancel_booking(
    booking_ref: str,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        return _cancel_booking_record(conn, booking_ref)
    finally:
        conn.close()


@app.get("/api/admin/buses", response_model=List[BusSummary], tags=["Admin"])
def admin_list_buses(_: UserResponse = Depends(require_admin)):
    return list_buses(
        origin=None,
        destination=None,
        bus_type=None,
        search=None,
        max_price=None,
        travel_date=date.today().isoformat(),
        sort="rating",
    )


@app.post(
    "/api/admin/buses",
    response_model=BusSummary,
    status_code=status.HTTP_201_CREATED,
    tags=["Admin"],
)
def admin_create_bus(
    payload: AdminBusCreateRequest,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM buses WHERE UPPER(bus_number) = UPPER(?)",
            (payload.bus_number.strip(),),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Bus number '{payload.bus_number}' already exists.",
            )
        cur = conn.execute(
            """
            INSERT INTO buses (
                name, bus_number, bus_type, operator, origin, destination,
                departure_time, arrival_time, duration, price, total_seats,
                amenities, pickup_points, drop_points, rating, image_key
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name.strip(),
                payload.bus_number.strip().upper(),
                payload.bus_type.strip(),
                payload.operator.strip(),
                payload.origin.strip(),
                payload.destination.strip(),
                payload.departure_time.strip(),
                payload.arrival_time.strip(),
                payload.duration.strip(),
                payload.price,
                payload.total_seats,
                json.dumps(payload.amenities),
                json.dumps(payload.pickup_points),
                json.dumps(payload.drop_points),
                payload.rating,
                payload.image_key.strip() or "bus1",
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM buses WHERE id = ?", (cur.lastrowid,)).fetchone()
        today_str = date.today().isoformat()
        return BusSummary(
            id=row["id"],
            name=row["name"],
            bus_number=row["bus_number"],
            bus_type=row["bus_type"],
            operator=row["operator"],
            origin=row["origin"],
            destination=row["destination"],
            departure_time=row["departure_time"],
            arrival_time=row["arrival_time"],
            duration=row["duration"],
            price=row["price"],
            total_seats=row["total_seats"],
            available_seats=row["total_seats"],
            amenities=json.loads(row["amenities"]),
            rating=row["rating"],
            image_key=row["image_key"],
            travel_date=today_str,
        )
    finally:
        conn.close()


@app.put("/api/admin/buses/{bus_id}", response_model=BusSummary, tags=["Admin"])
def admin_update_bus(
    bus_id: int,
    payload: AdminBusUpdateRequest,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM buses WHERE id = ?", (bus_id,)).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )
        updates = payload.model_dump(exclude_none=True)
        if updates:
            set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
            values = list(updates.values()) + [bus_id]
            conn.execute(f"UPDATE buses SET {set_clause} WHERE id = ?", values)
            conn.commit()
        updated = conn.execute("SELECT * FROM buses WHERE id = ?", (bus_id,)).fetchone()
        today_str = date.today().isoformat()
        booked = _get_booked_seats(conn, bus_id, today_str)
        return BusSummary(
            id=updated["id"],
            name=updated["name"],
            bus_number=updated["bus_number"],
            bus_type=updated["bus_type"],
            operator=updated["operator"],
            origin=updated["origin"],
            destination=updated["destination"],
            departure_time=updated["departure_time"],
            arrival_time=updated["arrival_time"],
            duration=updated["duration"],
            price=updated["price"],
            total_seats=updated["total_seats"],
            available_seats=max(0, updated["total_seats"] - len(booked)),
            amenities=json.loads(updated["amenities"]),
            rating=updated["rating"],
            image_key=updated["image_key"],
            travel_date=today_str,
        )
    finally:
        conn.close()


@app.delete("/api/admin/buses/{bus_id}", tags=["Admin"])
def admin_delete_bus(
    bus_id: int,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        existing = conn.execute("SELECT id FROM buses WHERE id = ?", (bus_id,)).fetchone()
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Bus not found"
            )
        conn.execute("DELETE FROM buses WHERE id = ?", (bus_id,))
        conn.commit()
        return {"message": "Bus deleted successfully."}
    finally:
        conn.close()


@app.get("/api/admin/users", response_model=List[AdminUserItem], tags=["Admin"])
def admin_list_users(_: UserResponse = Depends(require_admin)):
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT u.*,
                   COUNT(DISTINCT b.id) AS bookings_count,
                   COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.total_price ELSE 0 END), 0) AS total_spent
            FROM users u
            LEFT JOIN bookings b ON b.user_id = u.id OR LOWER(b.passenger_email) = LOWER(u.email)
            GROUP BY u.id
            ORDER BY u.role ASC, u.created_at DESC
            """
        ).fetchall()
        return [
            AdminUserItem(
                id=r["id"],
                name=r["name"],
                email=r["email"],
                phone=r["phone"] or "",
                role=r["role"],
                is_active=bool(r["is_active"]),
                created_at=r["created_at"],
                bookings_count=r["bookings_count"],
                total_spent=round(float(r["total_spent"]), 2),
            )
            for r in rows
        ]
    finally:
        conn.close()


@app.patch(
    "/api/admin/users/{user_id}/toggle-active",
    response_model=UserResponse,
    tags=["Admin"],
)
def admin_toggle_user_active(
    user_id: int,
    current_admin: UserResponse = Depends(require_admin),
):
    if user_id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot suspend your own admin account.",
        )
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )
        new_active = 0 if row["is_active"] else 1
        conn.execute(
            "UPDATE users SET is_active = ? WHERE id = ?", (new_active, user_id)
        )
        if new_active == 0:
            conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
        conn.commit()
        updated = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return _row_to_user(updated)
    finally:
        conn.close()


@app.get("/api/admin/offers", response_model=List[OfferResponse], tags=["Admin"])
def admin_list_offers(_: UserResponse = Depends(require_admin)):
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM offers ORDER BY id DESC").fetchall()
        return [
            OfferResponse(**{**dict(row), "is_active": bool(row["is_active"])})
            for row in rows
        ]
    finally:
        conn.close()


@app.post(
    "/api/admin/offers",
    response_model=OfferResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Admin"],
)
def admin_create_offer(
    payload: AdminOfferCreateRequest,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        code = payload.code.strip().upper()
        exists = conn.execute(
            "SELECT id FROM offers WHERE UPPER(code) = ?", (code,)
        ).fetchone()
        if exists:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Promo code '{code}' already exists.",
            )
        cur = conn.execute(
            """
            INSERT INTO offers (code, title, description, discount_percent, max_discount, min_amount, is_active)
            VALUES (?, ?, ?, ?, ?, ?, 1)
            """,
            (
                code,
                payload.title.strip(),
                payload.description.strip(),
                payload.discount_percent,
                payload.max_discount,
                payload.min_amount,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM offers WHERE id = ?", (cur.lastrowid,)).fetchone()
        return OfferResponse(**{**dict(row), "is_active": bool(row["is_active"])})
    finally:
        conn.close()


@app.patch("/api/admin/offers/{offer_id}/toggle", response_model=OfferResponse, tags=["Admin"])
def admin_toggle_offer(
    offer_id: int,
    _: UserResponse = Depends(require_admin),
):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM offers WHERE id = ?", (offer_id,)).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Offer not found"
            )
        new_active = 0 if row["is_active"] else 1
        conn.execute(
            "UPDATE offers SET is_active = ? WHERE id = ?", (new_active, offer_id)
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM offers WHERE id = ?", (offer_id,)).fetchone()
        return OfferResponse(**{**dict(updated), "is_active": bool(updated["is_active"])})
    finally:
        conn.close()


@app.get("/api/admin/messages", response_model=List[AdminMessageItem], tags=["Admin"])
def admin_list_messages(_: UserResponse = Depends(require_admin)):
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM contact_messages ORDER BY created_at DESC"
        ).fetchall()
        return [
            AdminMessageItem(
                id=r["id"],
                name=r["name"],
                email=r["email"],
                phone=r["phone"] or "",
                message=r["message"],
                created_at=r["created_at"],
            )
            for r in rows
        ]
    finally:
        conn.close()
