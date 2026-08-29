import logging
from threading import Lock

import redis
from app.core.config import settings

logger = logging.getLogger(settings.PROJECT_NAME)


class InMemoryRedisFallback:
    """In-memory Redis cache fallback for unit tests and local dev setups."""
    def __init__(self):
        self._store = {}

    def setex(self, name: str, time: int, value: str):
        self._store[name] = value

    def get(self, name: str) -> str | None:
        return self._store.get(name)

    def ping(self) -> bool:
        return True


class RedisClientSingleton:
    """Singleton wrapper that creates one shared Redis client or fallback."""

    _instance = None
    _lock = Lock()

    @classmethod
    def get_client(cls):
        if cls._instance is not None:
            return cls._instance

        with cls._lock:
            if cls._instance is not None:
                return cls._instance

            try:
                client = redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                    socket_connect_timeout=2,
                )
                client.ping()
                logger.info("Successfully connected to Redis container for token revocation cache.")
            except Exception as exc:
                logger.warning(
                    "Redis server not available (%s). Falling back to InMemoryRedisFallback cache for local operations.",
                    exc,
                )
                client = InMemoryRedisFallback()

            cls._instance = client
            return cls._instance


redis_client = RedisClientSingleton.get_client()
