from pydantic import BaseModel


class AnalyticsOverview(BaseModel):
    total_citizens: int
    applications: int
    pending_applications: int
    payments: int
    complaints: int
    announcements: int
    appointments: int
    recent_applications: list[dict]


class ServiceAnalyticsItem(BaseModel):
    service_id: str
    title_en: str
    title_bn: str
    is_active: bool
    applications: int
    pending_applications: int
    issued_applications: int
    revenue: float


class ComplaintAnalytics(BaseModel):
    total: int
    by_status: list[dict]
    by_category: list[dict]
    by_priority: list[dict]


class WardAnalyticsItem(BaseModel):
    ward_number: int
    citizens: int
    applications: int
    complaints: int
    appointments: int
    posts: int


class EngagementAnalytics(BaseModel):
    posts: int
    likes: int
    comments: int
    bookmarks: int
    active_citizens: int
    participation_rate: float
