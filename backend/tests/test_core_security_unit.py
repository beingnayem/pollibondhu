from datetime import timedelta
from unittest.mock import Mock

from jose import jwt

from app.core import security
from app.core.config import settings


def test_password_hash_and_verification_are_isolated_from_storage():
    hashed = security.hash_password("correct-password")

    assert hashed != "correct-password"
    assert security.verify_password("correct-password", hashed) is True
    assert security.verify_password("incorrect-password", hashed) is False


def test_access_and_refresh_tokens_contain_expected_subject_and_type():
    access = security.create_access_token("user-123", expires_delta=timedelta(minutes=1))
    refresh = security.create_refresh_token("user-123", expires_delta=timedelta(days=1))

    access_claims = jwt.decode(access, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    refresh_claims = jwt.decode(refresh, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])

    assert access_claims["sub"] == "user-123"
    assert access_claims["type"] == "access"
    assert refresh_claims["type"] == "refresh"


def test_blacklist_uses_cache_with_minimum_ttl(monkeypatch):
    cache = Mock()
    monkeypatch.setattr(security, "redis_client", cache)

    security.blacklist_token("token-value", expires_in_seconds=0)
    cache.setex.assert_called_once_with("blacklist:token-value", 1, "1")

    cache.get.return_value = "1"
    assert security.is_token_blacklisted("token-value") is True
    cache.get.return_value = None
    assert security.is_token_blacklisted("token-value") is False
