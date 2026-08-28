from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, Field, field_validator, ConfigDict


class ShomajPostCreate(BaseModel):
    ward_number: int = Field(..., ge=1, le=9, description="Ward number this discussion is categorised under")
    content: str = Field(..., min_length=1, max_length=2000, description="Text content of the post")
    category: str = Field(..., min_length=1, max_length=50, description="Discussion category (e.g. Help, Event, Alert, General)")

    @field_validator("content")
    @classmethod
    def validate_content_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Post content body cannot be empty or whitespace only.")
        return v


class ShomajPostResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    ward_number: int
    content: str
    category: str
    media_url: str | None = None
    is_hidden: bool
    created_at: datetime


class PostAuthorDetail(BaseModel):
    id: UUID
    name: str
    role: str
    avatar_url: str | None = None


class ShomajPostFeedItem(BaseModel):
    id: UUID
    ward_number: int
    content: str
    category: str
    media_url: str | None = None
    is_hidden: bool
    created_at: datetime
    author: PostAuthorDetail
    like_count: int = 0
    is_liked_by_me: bool = False
    comment_count: int = 0
    is_bookmarked_by_me: bool = False


class ShomajFeedResponse(BaseModel):
    items: list[ShomajPostFeedItem]
    total: int
    page: int
    limit: int
    pages: int


class ShomajCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000, description="Content text of the comment or reply")
    parent_id: UUID | None = Field(None, description="Parent comment ID if this is a nested reply")

    @field_validator("content")
    @classmethod
    def validate_content_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Comment content cannot be empty or whitespace only.")
        return v


class ShomajCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    post_id: UUID
    parent_id: UUID | None = None
    content: str
    created_at: datetime
    author: PostAuthorDetail
    replies: list["ShomajCommentResponse"] = []


class ShomajPostReportCreate(BaseModel):
    reason: str = Field(..., min_length=3, max_length=100, description="Reason for reporting the post")
    details: str | None = Field(None, max_length=500, description="Optional extra details")

    @field_validator("reason")
    @classmethod
    def validate_reason_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Reporting reason cannot be empty or whitespace only.")
        return v


class ShomajPostReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    post_id: UUID
    user_id: UUID
    reason: str
    details: str | None
    created_at: datetime


class ShomajPostModerate(BaseModel):
    action: str = Field(..., description="Action to perform: 'approve' or 'hide'")

    @field_validator("action")
    @classmethod
    def validate_action(cls, v: str) -> str:
        if v not in ["approve", "hide"]:
            raise ValueError("Action must be either 'approve' or 'hide'.")
        return v


class ShomajModerationQueueItem(BaseModel):
    id: UUID
    ward_number: int
    content: str
    category: str
    media_url: str | None = None
    is_hidden: bool
    created_at: datetime
    author: PostAuthorDetail
    report_count: int
    reports: list[ShomajPostReportResponse] = []


class ShomajModerationQueueResponse(BaseModel):
    items: list[ShomajModerationQueueItem]
    total: int
    page: int
    limit: int
    pages: int




