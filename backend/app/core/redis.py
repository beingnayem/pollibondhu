import logging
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


# Initialize cache client with fallback
try:
    redis_client = redis.from_url(
        settings.REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=2
    )
    redis_client.ping()
    logger.info("Successfully connected to Redis container for token revocation cache.")
except Exception as e:
    logger.warning(
        f"Redis server not available ({str(e)}). "
        "Falling back to InMemoryRedisFallback cache for local operations."
    )
    redis_client = InMemoryRedisFallback()
