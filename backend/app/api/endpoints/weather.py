from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Any

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.union import Union
from app.core.exceptions import ObjectNotFoundError
from app.services.weather import weather_service

router = APIRouter()


@router.get("")
def get_weather(
    lat: float | None = Query(None, description="Custom latitude coordinate"),
    lon: float | None = Query(None, description="Custom longitude coordinate"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves localized weather reports cached via Redis/in-memory.
    If no coordinates are supplied, defaults to the active Union's coordinates.
    """
    if lat is not None and lon is not None:
        union_id = f"custom_{round(lat, 2)}_{round(lon, 2)}"
    else:
        union = db.query(Union).first()
        if not union:
            # Default to Baniachong Sadar coordinates
            lat = 24.5152
            lon = 91.3189
            union_id = "default"
        else:
            lat = float(union.latitude) if union.latitude is not None else 24.5152
            lon = float(union.longitude) if union.longitude is not None else 91.3189
            union_id = str(union.id)

    return weather_service.get_weather(union_id=union_id, lat=lat, lon=lon)
