import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Any, Union
from jose import jwt
from app.core.config import settings
from app.core.redis import redis_client


def hash_password(password: str) -> str:
    """Hashes a plain text password using standard bcrypt."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain text password against a bcrypt hash."""
    return bcrypt.checkpw(
        plain_password.encode('utf-8'),
        hashed_password.encode('utf-8')
    )


def create_access_token(subject: Union[str, Any], expires_delta: timedelta = None) -> str:
    """Generates a short-lived access JWT token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": int(expire.timestamp()),
        "sub": str(subject),
        "type": "access"
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(subject: Union[str, Any], expires_delta: timedelta = None) -> str:
    """Generates a longer-lived refresh JWT token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    to_encode = {
        "exp": int(expire.timestamp()),
        "sub": str(subject),
        "type": "refresh"
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def blacklist_token(token: str, expires_in_seconds: int) -> None:
    """Blacklists a token inside Redis cache for a specified TTL."""
    # Enforce minimum 1-second TTL to avoid Redis errors
    ttl = max(1, expires_in_seconds)
    redis_client.setex(f"blacklist:{token}", ttl, "1")


def is_token_blacklisted(token: str) -> bool:
    """Checks if a token has been blacklisted inside Redis cache."""
    return redis_client.get(f"blacklist:{token}") is not None


def create_password_reset_token(subject: Union[str, Any]) -> str:
    """Generates a short-lived password reset JWT token (15 mins)."""
    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode = {
        "exp": int(expire.timestamp()),
        "sub": str(subject),
        "type": "password_reset"
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
