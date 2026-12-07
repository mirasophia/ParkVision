import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi import Query
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from typing import Literal
from pydantic import BaseModel

from app.database import engine
from app.auth import (
    ensure_users_table,
    get_current_user,
    require_roles,
    require_cv_api_key,
    router as auth_router,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_users_table()
    yield


app = FastAPI(title="ParkVision API", lifespan=lifespan)
app.include_router(auth_router)

from fastapi.middleware.cors import CORSMiddleware

# Local frontend origins
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
]

# Additional frontend origins for deployment
extra_origins = os.getenv("CORS_ORIGINS", "")
allowed_origins.extend(
    origin.strip().rstrip("/")
    for origin in extra_origins.split(",")
    if origin.strip()
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SlotStatusItem(BaseModel):
    slot_code: str
    status: Literal["available", "occupied"]


class ParkingStatusUpdate(BaseModel):
    source: str
    video_timestamp_sec: float | None = None
    slots: list[SlotStatusItem]

@app.get("/api/health")
def system_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "ok",
            "database": "connected"
        }
    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to the database."
        )


@app.get("/api/parking-slots")
def get_parking_slots(current_user: dict = Depends(get_current_user)):
    query = text("""
        SELECT slot_id, slot_code, current_status AS status, updated_at
        FROM parking_slots
        ORDER BY slot_code
    """)

    try:
        with engine.connect() as connection:
            rows = connection.execute(query).mappings().all()

        return {"slots": [dict(row) for row in rows]}
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load parking slots."
        )


@app.get("/api/parking-summary")
def get_parking_summary(current_user: dict = Depends(get_current_user)):
    query = text("""
        SELECT
            COUNT(*) AS total_slots,
            COUNT(*) FILTER (WHERE current_status = 'available')
                AS available_slots,
            COUNT(*) FILTER (WHERE current_status = 'occupied')
                AS occupied_slots
        FROM parking_slots
    """)

    try:
        with engine.connect() as connection:
            result = connection.execute(query).mappings().one()

        total = result["total_slots"]
        occupied = result["occupied_slots"]

        occupancy_rate = round(occupied / total * 100, 2) if total else 0

        return {
            "total_slots": total,
            "available_slots": result["available_slots"],
            "occupied_slots": occupied,
            "occupancy_rate": occupancy_rate
        }
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not calculate the parking summary."
        )


@app.get("/api/parking-activity")
def get_recent_parking_activity(
    limit: int = Query(default=6, ge=1, le=20),
    current_user: dict = Depends(get_current_user),
):
    """Return recent slot status changes for the dashboard."""
    query = text("""
        SELECT s.slot_code, h.status, h.changed_at
        FROM slot_status_history AS h
        JOIN parking_slots AS s ON s.slot_id = h.slot_id
        ORDER BY h.changed_at DESC, h.history_id DESC
        LIMIT :limit
    """)

    try:
        with engine.connect() as connection:
            rows = connection.execute(query, {"limit": limit}).mappings().all()

        return {"activities": [dict(row) for row in rows]}
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load recent parking activity."
        )


@app.get("/api/parking-slots/{slot_code}/history")
def get_slot_history(slot_code: str, current_user: dict = Depends(get_current_user)):
    query = text("""
        SELECT h.status, h.changed_at
        FROM slot_status_history AS h
        JOIN parking_slots AS s ON s.slot_id = h.slot_id
        WHERE s.slot_code = :slot_code
        ORDER BY h.changed_at ASC, h.history_id ASC
    """)

    try:
        with engine.connect() as connection:
            rows = connection.execute(
                query, {"slot_code": slot_code}
            ).mappings().all()

        if not rows:
            slot_exists_query = text("""
                SELECT 1 FROM parking_slots WHERE slot_code = :slot_code
            """)
            with engine.connect() as connection:
                slot_exists = connection.execute(
                    slot_exists_query, {"slot_code": slot_code}
                ).first()

            if not slot_exists:
                raise HTTPException(
                    status_code=404,
                    detail=f"Parking slot {slot_code} was not found."
                )

        return {
            "slot_code": slot_code,
            "history": [dict(row) for row in rows]
        }
    except HTTPException:
        raise
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load parking slot history."
        )


@app.get("/api/parking-slots/{slot_code}")
def get_parking_slot(slot_code: str, current_user: dict = Depends(get_current_user)):
    query = text("""
        SELECT
            slot_id,
            area_id,
            slot_code,
            roi_coordinates,
            current_status AS status,
            updated_at
        FROM parking_slots
        WHERE slot_code = :slot_code
    """)

    try:
        with engine.connect() as connection:
            row = connection.execute(
                query, {"slot_code": slot_code}
            ).mappings().first()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail=f"Parking slot {slot_code} was not found."
            )

        return dict(row)
    except HTTPException:
        raise
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load parking slot details."
        )

@app.post("/api/parking-status-updates")
def update_parking_status(
    payload: ParkingStatusUpdate,
    _authorized_cv: None = Depends(require_cv_api_key),
):
    changed_slots = []
    unchanged_slots = []

    try:
        with engine.begin() as connection:
            # Pastikan semua kode slot terdaftar sebelum memproses update.
            known_slots = connection.execute(
                text("""
                    SELECT slot_code, current_status
                    FROM parking_slots
                    WHERE slot_code = ANY(:slot_codes)
                    FOR UPDATE
                """),
                {"slot_codes": [slot.slot_code for slot in payload.slots]}
            ).mappings().all()

            slot_statuses = {
                row["slot_code"]: row["current_status"]
                for row in known_slots
            }

            unknown_codes = [
                slot.slot_code
                for slot in payload.slots
                if slot.slot_code not in slot_statuses
            ]

            if unknown_codes:
                raise HTTPException(
                    status_code=404,
                    detail={
                        "message": "One or more slot codes are unregistered.",
                        "unknown_slot_codes": unknown_codes
                    }
                )

            for slot in payload.slots:
                current_status = slot_statuses[slot.slot_code]

                has_history = connection.execute(
                    text("""
                        SELECT 1
                        FROM slot_status_history AS h
                        JOIN parking_slots AS s ON s.slot_id = h.slot_id
                        WHERE s.slot_code = :slot_code
                        LIMIT 1
                    """),
                    {"slot_code": slot.slot_code}
                ).first()

                if current_status == slot.status:
                    # Catat status awal jika riwayat slot ini belum ada.
                    if not has_history:
                        connection.execute(
                            text("""
                                INSERT INTO slot_status_history
                                    (slot_id, status, changed_at)
                                SELECT slot_id, :status, NOW()
                                FROM parking_slots
                                WHERE slot_code = :slot_code
                            """),
                            {
                                "slot_code": slot.slot_code,
                                "status": slot.status
                            }
                        )

                    unchanged_slots.append(slot.slot_code)
                    continue

                connection.execute(
                    text("""
                        UPDATE parking_slots
                        SET current_status = :status,
                            updated_at = NOW()
                        WHERE slot_code = :slot_code
                    """),
                    {
                        "slot_code": slot.slot_code,
                        "status": slot.status
                    }
                )

                connection.execute(
                    text("""
                        INSERT INTO slot_status_history
                            (slot_id, status, changed_at)
                        SELECT slot_id, :status, NOW()
                        FROM parking_slots
                        WHERE slot_code = :slot_code
                    """),
                    {
                        "slot_code": slot.slot_code,
                        "status": slot.status
                    }
                )

                changed_slots.append(slot.slot_code)

        return {
            "message": "Parking status updates were processed.",
            "source": payload.source,
            "changed_slots": changed_slots,
            "unchanged_slots": unchanged_slots
        }

    except HTTPException:
        raise
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not save parking status updates."
        )


@app.get("/api/admin/dashboard", tags=["Admin"])
def get_admin_dashboard(current_admin: dict = Depends(require_roles("admin"))):
    """Admin-only overview; students receive 403 and unauthenticated callers 401."""
    query = text("""
        SELECT
            (SELECT COUNT(*) FROM users) AS total_users,
            (SELECT COUNT(*) FROM users WHERE role = 'student') AS student_users,
            (SELECT COUNT(*) FROM users WHERE role = 'admin') AS admin_users,
            (SELECT COUNT(*) FROM parking_slots) AS total_slots,
            (SELECT COUNT(*) FROM parking_slots
                WHERE current_status = 'available') AS available_slots,
            (SELECT COUNT(*) FROM parking_slots
                WHERE current_status = 'occupied') AS occupied_slots,
            (SELECT COUNT(*) FROM slot_status_history) AS history_records
    """)

    try:
        with engine.connect() as connection:
            summary = connection.execute(query).mappings().one()
        return {
            "admin": current_admin,
            "summary": dict(summary),
        }
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load the Admin Console summary."
        )


@app.get("/api/admin/users", tags=["Admin"])
def get_admin_users(current_admin: dict = Depends(require_roles("admin"))):
    """Return account metadata for the protected Admin Console."""
    query = text("""
        SELECT user_id, name, email, role, created_at, is_active
        FROM users
        ORDER BY created_at DESC, user_id DESC
    """)
    try:
        with engine.connect() as connection:
            users = connection.execute(query).mappings().all()
        return {"users": [dict(user) for user in users]}
    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Could not load the account list."
        )