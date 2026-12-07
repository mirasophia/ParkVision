import os
import re
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from pwdlib import PasswordHash
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.database import engine

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
bearer_scheme = HTTPBearer(auto_error=False)
password_hasher = PasswordHash.recommended()


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class UpdateProfileRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)


def ensure_users_table() -> None:
    """Create the authentication table without changing the parking tables."""
    statement = text("""
        CREATE TABLE IF NOT EXISTS users (
            user_id BIGSERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role VARCHAR(20) NOT NULL DEFAULT 'student'
                CHECK (role IN ('student', 'admin')),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            is_active BOOLEAN NOT NULL DEFAULT TRUE
        )
    """)
    with engine.begin() as connection:
        connection.execute(statement)


def _get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY", "")
    if len(secret) < 32 or secret.startswith("replace_"):
        raise HTTPException(
            status_code=503,
            detail="Configure JWT_SECRET_KEY with a strong secret.",
        )
    return secret


def _create_access_token(user_id: int) -> tuple[str, int]:
    expire_minutes = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    if expire_minutes < 1:
        expire_minutes = 60
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=expire_minutes)
    token = jwt.encode(
        {"sub": str(user_id), "iat": now, "exp": expires_at},
        _get_jwt_secret(),
        algorithm="HS256",
    )
    return token, expire_minutes * 60


def _public_user(row) -> dict:
    return {
        "user_id": row["user_id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "created_at": row["created_at"],
    }


def _normalize_email(email: str) -> str:
    normalized = email.strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", normalized):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    return normalized


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    email = _normalize_email(payload.email)
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Name is required.")

    password_hash = password_hasher.hash(payload.password)
    try:
        with engine.begin() as connection:
            row = connection.execute(
                text("""
                    INSERT INTO users (name, email, password_hash, role)
                    VALUES (:name, :email, :password_hash, 'student')
                    RETURNING user_id, name, email, role, created_at
                """),
                {"name": name, "email": email, "password_hash": password_hash},
            ).mappings().one()
        return {"message": "Registration successful.", "user": _public_user(row)}
    except IntegrityError:
        raise HTTPException(status_code=409, detail="This email address is already registered.")
    except SQLAlchemyError:
        raise HTTPException(status_code=500, detail="Could not save the account.")


@router.post("/login")
def login(payload: LoginRequest):
    email = _normalize_email(payload.email)
    try:
        with engine.connect() as connection:
            row = connection.execute(
                text("""
                    SELECT user_id, name, email, password_hash, role, created_at, is_active
                    FROM users WHERE email = :email
                """),
                {"email": email},
            ).mappings().first()
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="The database is unavailable.")

    if row is None or not row["is_active"] or not password_hasher.verify(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email address or password.")

    token, expires_in = _create_access_token(row["user_id"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": _public_user(row),
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Sign in to continue.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        claims = jwt.decode(
            credentials.credentials,
            _get_jwt_secret(),
            algorithms=["HS256"],
        )
        user_id = int(claims["sub"])
    except HTTPException:
        raise
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Your session is invalid or has expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        with engine.connect() as connection:
            row = connection.execute(
                text("""
                    SELECT user_id, name, email, role, created_at, is_active
                    FROM users WHERE user_id = :user_id
                """),
                {"user_id": user_id},
            ).mappings().first()
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="The database is unavailable.")

    if row is None or not row["is_active"]:
        raise HTTPException(status_code=401, detail="The account is inactive or could not be found.")
    return _public_user(row)


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}


@router.patch("/me")
def update_me(payload: UpdateProfileRequest, current_user: dict = Depends(get_current_user)):
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Name is required.")

    try:
        with engine.begin() as connection:
            row = connection.execute(
                text("""
                    UPDATE users
                    SET name = :name
                    WHERE user_id = :user_id AND is_active
                    RETURNING user_id, name, email, role, created_at
                """),
                {"name": name, "user_id": current_user["user_id"]},
            ).mappings().first()
    except SQLAlchemyError:
        raise HTTPException(status_code=500, detail="Could not update your profile.")

    if row is None:
        raise HTTPException(status_code=401, detail="The account is inactive or could not be found.")
    return {"user": _public_user(row)}


def require_roles(*allowed_roles: str):
    def dependency(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Your account does not have permission to access this resource.")
        return current_user
    return dependency


def require_cv_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")) -> None:
    configured_key = os.getenv("CV_API_KEY", "")
    if not configured_key or configured_key.startswith("replace_"):
        raise HTTPException(status_code=503, detail="CV_API_KEY is missing from the backend configuration.")
    if x_api_key is None or not secrets.compare_digest(x_api_key, configured_key):
        raise HTTPException(status_code=401, detail="The computer vision API key is invalid.")
