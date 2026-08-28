import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

class NotificationBase(BaseModel):
    message_en: str = Field(..., description="English notification content")
    message_bn: str = Field(..., description="Bengali notification content")
    redirect_url: str | None = Field(None, description="Optional relative redirect URL path")

class NotificationCreate(NotificationBase):
    user_id: uuid.UUID = Field(..., description="Target user ID for the notification")

class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    is_read: bool
    created_at: datetime
