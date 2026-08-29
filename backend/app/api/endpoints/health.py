from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.db.session import get_db
from app.core.config import settings
# pyrefly: ignore [missing-import]
import redis

router = APIRouter()


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """
    Health check endpoint to verify backend, database, and Redis connectivity.
    """
    status = {
        "status": "healthy",
        "services": {
            "backend": "online",
            "database": "offline",
            "redis": "offline"
        }
    }

    # Verify Database connection
    try:
        db.execute(text("SELECT 1"))
        status["services"]["database"] = "online"
    except Exception as e:
        status["status"] = "unhealthy"
        status["services"]["database"] = "error" if settings.ENVIRONMENT.lower() == "production" else f"error: {str(e)}"

    # Verify Redis connection (optional / soft dependency for now)
    try:
        r = redis.from_url(settings.REDIS_URL, socket_timeout=1)
        r.ping()
        status["services"]["redis"] = "online"
    except Exception as e:
        # We don't mark the whole app unhealthy just because Redis is down, but we report it
        status["services"]["redis"] = "error" if settings.ENVIRONMENT.lower() == "production" else f"error: {str(e)}"

    return JSONResponse(status_code=200 if status["status"] == "healthy" else 503, content=status)
