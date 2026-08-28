from datetime import date, datetime
from uuid import UUID
from pydantic import BaseModel, Field, field_validator, ConfigDict


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name_en: str
    full_name_bn: str
    nid: str | None = None
    brn: str | None = None
    date_of_birth: date
    ward_number: int
    village: str
    profile_picture_url: str | None = None


class AdminUserListItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    phone: str
    role: str
    is_blocked: bool
    created_at: datetime
    profile: ProfileResponse | None = None


class AdminUserListResponse(BaseModel):
    items: list[AdminUserListItemResponse]
    total: int


class UserUpdateRole(BaseModel):
    role: str = Field(..., description="Target role to assign")

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        valid_roles = {
            "Citizen",
            "SuperAdmin",
            "UnionAdmin",
            "ServiceOfficer",
            "AgricultureOfficer",
            "Moderator",
            "ContentManager",
        }
        if v not in valid_roles:
            raise ValueError(f"Invalid role '{v}'. Must be one of {valid_roles}")
        return v


class UserUpdateStatus(BaseModel):
    is_blocked: bool = Field(..., description="Block or unblock account status")


class AdminUserProfileUpdate(BaseModel):
    """Editable account fields for authorised administrators."""
    phone: str | None = Field(None, min_length=8, max_length=15)
    full_name_en: str | None = Field(None, min_length=3, max_length=100)
    full_name_bn: str | None = Field(None, min_length=3, max_length=100)
    ward_number: int | None = Field(None, ge=1, le=9)
    village: str | None = Field(None, min_length=2, max_length=100)
