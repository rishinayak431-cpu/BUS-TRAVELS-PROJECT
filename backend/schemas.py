from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class UserRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=120)
    phone: Optional[str] = Field(default="", max_length=20)
    password: str = Field(min_length=6, max_length=100)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address")
        return cleaned


class UserLoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=1, max_length=100)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    role: str
    is_active: bool
    created_at: str


class AuthResponse(BaseModel):
    token: str
    user: UserResponse


class AdminUserItem(UserResponse):
    bookings_count: int
    total_spent: float


class SeatInfo(BaseModel):
    seat_number: str
    status: str  # "available" | "booked"


class BusSummary(BaseModel):
    id: int
    name: str
    bus_number: str
    bus_type: str
    operator: str
    origin: str
    destination: str
    departure_time: str
    arrival_time: str
    duration: str
    price: float
    total_seats: int
    available_seats: int
    amenities: List[str]
    rating: float
    image_key: str
    travel_date: str


class BusDetail(BusSummary):
    pickup_points: List[str]
    drop_points: List[str]
    seats: List[SeatInfo]


class AdminBusCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    bus_number: str = Field(min_length=2, max_length=30)
    bus_type: str = Field(min_length=2, max_length=50)
    operator: str = Field(min_length=2, max_length=100)
    origin: str = Field(min_length=2, max_length=60)
    destination: str = Field(min_length=2, max_length=60)
    departure_time: str = Field(min_length=2, max_length=20)
    arrival_time: str = Field(min_length=2, max_length=20)
    duration: str = Field(min_length=2, max_length=20)
    price: float = Field(gt=0)
    total_seats: int = Field(default=40, ge=20, le=60)
    amenities: List[str] = Field(default_factory=lambda: ["AC", "Charging Port"])
    pickup_points: List[str] = Field(default_factory=lambda: ["Central Stand"])
    drop_points: List[str] = Field(default_factory=lambda: ["Main Bus Stand"])
    rating: float = Field(default=4.5, ge=1.0, le=5.0)
    image_key: str = Field(default="bus1")


class AdminBusUpdateRequest(BaseModel):
    name: Optional[str] = None
    bus_type: Optional[str] = None
    operator: Optional[str] = None
    origin: Optional[str] = None
    destination: Optional[str] = None
    departure_time: Optional[str] = None
    arrival_time: Optional[str] = None
    duration: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    rating: Optional[float] = Field(default=None, ge=1.0, le=5.0)
    image_key: Optional[str] = None


class SeatsResponse(BaseModel):
    bus_id: int
    travel_date: str
    total_seats: int
    available_seats: int
    booked_seats: List[str]
    seats: List[SeatInfo]
    updated_at: str


class OfferResponse(BaseModel):
    id: int
    code: str
    title: str
    description: str
    discount_percent: float
    max_discount: float
    min_amount: float
    is_active: bool = True


class AdminOfferCreateRequest(BaseModel):
    code: str = Field(min_length=3, max_length=20)
    title: str = Field(min_length=3, max_length=100)
    description: str = Field(min_length=5, max_length=250)
    discount_percent: float = Field(gt=0, le=90)
    max_discount: float = Field(gt=0)
    min_amount: float = Field(default=0, ge=0)


class PromoValidateRequest(BaseModel):
    code: str
    subtotal: float = Field(ge=0)


class PromoValidateResponse(BaseModel):
    valid: bool
    code: Optional[str] = None
    discount_amount: float = 0.0
    message: str


class PriceCalculateRequest(BaseModel):
    bus_id: int
    seats: List[str]
    promo_code: Optional[str] = None


class PriceCalculateResponse(BaseModel):
    bus_id: int
    seat_count: int
    base_price: float
    subtotal: float
    discount_amount: float
    service_fee: float
    total_price: float
    promo_applied: Optional[str] = None
    promo_message: Optional[str] = None


class BookingCreateRequest(BaseModel):
    bus_id: int
    travel_date: str
    seats: List[str] = Field(min_length=1, max_length=6)
    passenger_name: str = Field(min_length=2, max_length=100)
    passenger_email: str = Field(min_length=5, max_length=120)
    passenger_phone: str = Field(min_length=7, max_length=20)
    pickup_point: str = Field(min_length=2, max_length=120)
    drop_point: str = Field(min_length=2, max_length=120)
    promo_code: Optional[str] = None

    @field_validator("travel_date")
    @classmethod
    def validate_travel_date(cls, value: str) -> str:
        try:
            parsed = date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("travel_date must be in YYYY-MM-DD format") from exc
        if parsed < date.today():
            raise ValueError("travel_date cannot be in the past")
        return value

    @field_validator("passenger_email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address")
        return cleaned

    @field_validator("seats")
    @classmethod
    def normalize_seats(cls, value: List[str]) -> List[str]:
        normalized = [s.strip().upper() for s in value if s.strip()]
        if not normalized:
            raise ValueError("Select at least one seat")
        if len(set(normalized)) != len(normalized):
            raise ValueError("Duplicate seats are not allowed")
        if len(normalized) > 6:
            raise ValueError("You can book at most 6 seats per reservation")
        return normalized


class BookingResponse(BaseModel):
    id: int
    booking_ref: str
    bus_id: int
    bus_name: str
    bus_number: str
    bus_type: str
    operator: str
    origin: str
    destination: str
    departure_time: str
    arrival_time: str
    duration: str
    travel_date: str
    seats: List[str]
    passenger_name: str
    passenger_email: str
    passenger_phone: str
    pickup_point: str
    drop_point: str
    base_price: float
    subtotal: float
    discount_amount: float
    service_fee: float
    total_price: float
    promo_code: Optional[str] = None
    status: str
    created_at: str


class ContactCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=120)
    phone: Optional[str] = Field(default="", max_length=20)
    message: str = Field(min_length=5, max_length=1000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Please provide a valid email address")
        return cleaned


class ContactResponse(BaseModel):
    id: int
    message: str
    created_at: str


class AdminMessageItem(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    message: str
    created_at: str


class RevenueByTypeItem(BaseModel):
    bus_type: str
    bookings: int
    revenue: float


class AdminOverviewResponse(BaseModel):
    total_revenue: float
    total_bookings: int
    confirmed_bookings: int
    cancelled_bookings: int
    total_buses: int
    total_users: int
    active_offers: int
    total_messages: int
    today_bookings: int
    revenue_by_type: List[RevenueByTypeItem]
    recent_bookings: List[BookingResponse]


class HealthResponse(BaseModel):
    status: str
    database: str
    buses_count: int
    active_bookings_count: int
    users_count: int
    timestamp: str
