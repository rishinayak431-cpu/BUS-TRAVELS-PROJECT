import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import List

_default_db = (
    Path("/tmp") / "bus_booking.db"
    if os.getenv("VERCEL")
    else Path(__file__).resolve().parent / "bus_booking.db"
)
DB_PATH = Path(os.getenv("DATABASE_PATH", str(_default_db)))


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
    ).hex()
    return f"scrypt${salt}${derived}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt, expected_hex = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt.encode("utf-8"),
            n=16384,
            r=8,
            p=1,
        ).hex()
        return hmac.compare_digest(derived, expected_hex)
    except Exception:
        return False


def get_seat_labels(total_seats: int = 40) -> List[str]:
    """Generate a standard 2x2 bus seat layout (A1..A10, B1..B10, C1..C10, D1..D10)."""
    rows = ["A", "B", "C", "D"]
    per_row = max(1, total_seats // len(rows))
    labels: List[str] = []
    for row in rows:
        for num in range(1, per_row + 1):
            labels.append(f"{row}{num}")
            if len(labels) == total_seats:
                return labels
    return labels


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db() -> None:
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                phone TEXT DEFAULT '',
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS buses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                bus_number TEXT NOT NULL UNIQUE,
                bus_type TEXT NOT NULL,
                operator TEXT NOT NULL,
                origin TEXT NOT NULL,
                destination TEXT NOT NULL,
                departure_time TEXT NOT NULL,
                arrival_time TEXT NOT NULL,
                duration TEXT NOT NULL,
                price REAL NOT NULL,
                total_seats INTEGER NOT NULL DEFAULT 40,
                amenities TEXT NOT NULL,
                pickup_points TEXT NOT NULL,
                drop_points TEXT NOT NULL,
                rating REAL NOT NULL DEFAULT 4.5,
                image_key TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS offers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                discount_percent REAL NOT NULL,
                max_discount REAL NOT NULL,
                min_amount REAL NOT NULL DEFAULT 0,
                is_active INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_ref TEXT NOT NULL UNIQUE,
                bus_id INTEGER NOT NULL,
                user_id INTEGER,
                travel_date TEXT NOT NULL,
                passenger_name TEXT NOT NULL,
                passenger_email TEXT NOT NULL,
                passenger_phone TEXT NOT NULL,
                pickup_point TEXT NOT NULL,
                drop_point TEXT NOT NULL,
                base_price REAL NOT NULL,
                subtotal REAL NOT NULL,
                discount_amount REAL NOT NULL DEFAULT 0,
                service_fee REAL NOT NULL DEFAULT 0,
                total_price REAL NOT NULL,
                promo_code TEXT,
                status TEXT NOT NULL DEFAULT 'confirmed',
                created_at TEXT NOT NULL,
                FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS booked_seats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                booking_id INTEGER NOT NULL,
                bus_id INTEGER NOT NULL,
                travel_date TEXT NOT NULL,
                seat_number TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'confirmed',
                FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
                FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
            );

            CREATE UNIQUE INDEX IF NOT EXISTS idx_active_seat
                ON booked_seats (bus_id, travel_date, seat_number)
                WHERE status = 'confirmed';

            CREATE INDEX IF NOT EXISTS idx_bookings_email
                ON bookings (passenger_email);

            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        # Safe migration for existing DBs created before auth was added
        booking_cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(bookings)").fetchall()
        }
        if "user_id" not in booking_cols:
            conn.execute("ALTER TABLE bookings ADD COLUMN user_id INTEGER")

        now_iso = datetime.now(timezone.utc).isoformat()

        # Seed default Admin & Demo User accounts if missing
        admin_exists = conn.execute(
            "SELECT id FROM users WHERE email = ?", ("admin@busticket.com",)
        ).fetchone()
        if not admin_exists:
            conn.execute(
                """
                INSERT INTO users (name, email, phone, password_hash, role, is_active, created_at)
                VALUES (?, ?, ?, ?, 'admin', 1, ?)
                """,
                (
                    "System Admin",
                    "admin@busticket.com",
                    "+91 9000000001",
                    hash_password("Admin@123"),
                    now_iso,
                ),
            )

        demo_user = conn.execute(
            "SELECT id FROM users WHERE email = ?", ("demo@busticket.com",)
        ).fetchone()
        if not demo_user:
            cur = conn.execute(
                """
                INSERT INTO users (name, email, phone, password_hash, role, is_active, created_at)
                VALUES (?, ?, ?, ?, 'user', 1, ?)
                """,
                (
                    "Aarav Sharma",
                    "demo@busticket.com",
                    "+91 9876543210",
                    hash_password("User@123"),
                    now_iso,
                ),
            )
            demo_user_id = cur.lastrowid
        else:
            demo_user_id = demo_user["id"]

        # Seed buses if empty
        bus_count = conn.execute("SELECT COUNT(*) FROM buses").fetchone()[0]
        if bus_count == 0:
            buses_seed = [
                (
                    "Swift Express Deluxe",
                    "EX-1042",
                    "AC Deluxe",
                    "Swift Travels",
                    "Mumbai",
                    "Pune",
                    "06:30 AM",
                    "10:00 AM",
                    "3h 30m",
                    480.0,
                    40,
                    json.dumps(["AC", "WiFi", "Charging Port", "Water Bottle", "Live Tracking"]),
                    json.dumps(["Dadar TT Circle", "Chembur Naka", "Vashi Plaza"]),
                    json.dumps(["Wakad Bridge", "Shivajinagar", "Swargate Stand"]),
                    4.8,
                    "bus1",
                ),
                (
                    "Royal Voyager Sleeper",
                    "RV-2201",
                    "Sleeper AC",
                    "Royal Lines",
                    "Delhi",
                    "Jaipur",
                    "09:00 PM",
                    "03:15 AM",
                    "6h 15m",
                    890.0,
                    40,
                    json.dumps(["AC", "Blanket", "Reading Light", "Charging Port", "Snacks"]),
                    json.dumps(["Kashmiri Gate ISBT", "Dhaula Kuan", "IFFCO Chowk"]),
                    json.dumps(["Sindhi Camp", "Narayan Singh Circle", "Jaipur Junction"]),
                    4.7,
                    "bus2",
                ),
                (
                    "MetroLine Tourist Coach",
                    "ML-3188",
                    "Tourist AC",
                    "MetroLine Fleet",
                    "Bengaluru",
                    "Mysuru",
                    "07:45 AM",
                    "10:45 AM",
                    "3h 00m",
                    420.0,
                    40,
                    json.dumps(["AC", "Pushback Seats", "Charging Port", "Water Bottle"]),
                    json.dumps(["Majestic Bus Stand", "Kengeri Satellite", "Bidadi"]),
                    json.dumps(["Columbia Asia", "Mysuru Palace Gate", "Suburban Stand"]),
                    4.6,
                    "bus3",
                ),
                (
                    "Veloce Private Luxury",
                    "VL-4009",
                    "Private Luxury",
                    "Veloce Coaches",
                    "Mumbai",
                    "Goa",
                    "08:30 PM",
                    "07:30 AM",
                    "11h 00m",
                    1450.0,
                    40,
                    json.dumps(["AC", "WiFi", "Blanket", "Pillow", "Charging Port", "Entertainment"]),
                    json.dumps(["Borivali East", "Bandra Kurla", "Panvel Bypass"]),
                    json.dumps(["Mapusa Court", "Panjim Kadamba", "Margao KTC"]),
                    4.9,
                    "bus5",
                ),
                (
                    "GreenWheel Electric AC",
                    "GW-5510",
                    "Electric AC",
                    "GreenWheel Transit",
                    "Pune",
                    "Mumbai",
                    "05:15 PM",
                    "08:45 PM",
                    "3h 30m",
                    520.0,
                    40,
                    json.dumps(["AC", "Zero Emission", "WiFi", "USB-C Ports", "Live Tracking"]),
                    json.dumps(["Swargate", "Deccan Gymkhana", "Hinjewadi Phase 1"]),
                    json.dumps(["Belapur CBD", "Sion Circle", "Dadar East"]),
                    4.8,
                    "bus6",
                ),
                (
                    "Horizon Volvo Express",
                    "HZ-6120",
                    "AC Deluxe",
                    "Horizon Travels",
                    "Hyderabad",
                    "Bengaluru",
                    "10:00 PM",
                    "07:00 AM",
                    "9h 00m",
                    1290.0,
                    40,
                    json.dumps(["AC", "WiFi", "Blanket", "Water Bottle", "Emergency Exit", "GPS"]),
                    json.dumps(["Ameerpet", "Gachibowli", "Shamshabad"]),
                    json.dumps(["Hebbal Flyover", "Silk Board", "Madiwala"]),
                    4.7,
                    "bus8",
                ),
                (
                    "Apex Night Sleeper",
                    "AP-7045",
                    "Sleeper AC",
                    "Apex Roadways",
                    "Jaipur",
                    "Delhi",
                    "11:00 PM",
                    "05:00 AM",
                    "6h 00m",
                    850.0,
                    40,
                    json.dumps(["AC", "Blanket", "Charging Port", "Live Tracking"]),
                    json.dumps(["Sindhi Camp", "Transport Nagar", "Kukas"]),
                    json.dumps(["Gurgaon Rajiv Chowk", "Mahipalpur", "Kashmiri Gate"]),
                    4.5,
                    "bus9",
                ),
                (
                    "Coastal Star Tourist",
                    "CS-8834",
                    "Tourist AC",
                    "Coastal Star",
                    "Chennai",
                    "Bengaluru",
                    "06:00 AM",
                    "12:15 PM",
                    "6h 15m",
                    740.0,
                    40,
                    json.dumps(["AC", "WiFi", "Snacks", "Water Bottle", "Pushback Seats"]),
                    json.dumps(["Koyambedu CMBT", "Sriperumbudur", "Kanchipuram Bypass"]),
                    json.dumps(["Electronic City", "Silk Board", "Shantinagar"]),
                    4.6,
                    "bus10",
                ),
            ]
            conn.executemany(
                """
                INSERT INTO buses (
                    name, bus_number, bus_type, operator, origin, destination,
                    departure_time, arrival_time, duration, price, total_seats,
                    amenities, pickup_points, drop_points, rating, image_key
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                buses_seed,
            )

        # Seed promo offers if empty
        offer_count = conn.execute("SELECT COUNT(*) FROM offers").fetchone()[0]
        if offer_count == 0:
            offers_seed = [
                (
                    "FIRST15",
                    "15% Off First Ride",
                    "Save 15% on your first bus booking up to Rs 250.",
                    15.0,
                    250.0,
                    300.0,
                    1,
                ),
                (
                    "BUS10",
                    "Flat 10% Weekend Saver",
                    "Get 10% instant discount on any route up to Rs 200.",
                    10.0,
                    200.0,
                    0.0,
                    1,
                ),
                (
                    "SAVE20",
                    "20% Group Discount",
                    "Book 2 or more seats (min Rs 900) and save up to Rs 400.",
                    20.0,
                    400.0,
                    900.0,
                    1,
                ),
            ]
            conn.executemany(
                """
                INSERT INTO offers (code, title, description, discount_percent, max_discount, min_amount, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                offers_seed,
            )

        # Seed sample bookings if empty
        booking_count = conn.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        if booking_count == 0:
            today_str = date.today().isoformat()
            tomorrow_str = (date.today() + timedelta(days=1)).isoformat()

            sample_reservations = [
                ("BTB-DEMO01", 1, demo_user_id, today_str, "Aarav Sharma", "demo@busticket.com", "9876543210", "Dadar TT Circle", "Shivajinagar", 480.0, ["A2", "A3", "B5", "C4", "D7"]),
                ("BTB-DEMO02", 1, None, tomorrow_str, "Priya Nair", "priya@busticket.com", "9876501234", "Vashi Plaza", "Swargate Stand", 480.0, ["A1", "B2", "C8"]),
                ("BTB-DEMO03", 2, None, today_str, "Rohan Verma", "rohan@busticket.com", "9811223344", "Kashmiri Gate ISBT", "Sindhi Camp", 890.0, ["A4", "A5", "B3", "D1"]),
                ("BTB-DEMO04", 4, None, today_str, "Meera Joshi", "meera@busticket.com", "9822334455", "Borivali East", "Panjim Kadamba", 1450.0, ["A2", "B1", "B2", "C5", "C6", "D9"]),
                ("BTB-DEMO05", 5, None, today_str, "Vikram Rao", "vikram@busticket.com", "9833445566", "Swargate", "Dadar East", 520.0, ["B4", "C3", "D2"]),
            ]

            for ref, bus_id, user_id, travel_date, name, email, phone, pickup, drop, base_price, seats in sample_reservations:
                subtotal = round(base_price * len(seats), 2)
                service_fee = round(len(seats) * 20.0, 2)
                total = round(subtotal + service_fee, 2)
                cur = conn.execute(
                    """
                    INSERT INTO bookings (
                        booking_ref, bus_id, user_id, travel_date, passenger_name, passenger_email,
                        passenger_phone, pickup_point, drop_point, base_price, subtotal,
                        discount_amount, service_fee, total_price, promo_code, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
                    """,
                    (ref, bus_id, user_id, travel_date, name, email, phone, pickup, drop, base_price, subtotal, 0.0, service_fee, total, None, now_iso),
                )
                booking_id = cur.lastrowid
                conn.executemany(
                    """
                    INSERT INTO booked_seats (booking_id, bus_id, travel_date, seat_number, status)
                    VALUES (?, ?, ?, ?, 'confirmed')
                    """,
                    [(booking_id, bus_id, travel_date, seat) for seat in seats],
                )
        else:
            # Link seeded demo booking to demo user if unlinked
            conn.execute(
                """
                UPDATE bookings
                SET user_id = ?
                WHERE LOWER(passenger_email) = 'demo@busticket.com' AND user_id IS NULL
                """,
                (demo_user_id,),
            )

        conn.commit()
    finally:
        conn.close()
