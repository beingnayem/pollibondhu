from datetime import datetime
from typing import Any

from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: str
    actor_id: str | None
    actor_name: str | None
    actor_phone: str | None
    action: str
    entity: str
    entity_id: str | None
    occurred_at: datetime
    metadata: dict[str, Any]
