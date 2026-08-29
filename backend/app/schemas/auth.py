import re
from datetime import date, datetime
from uuid import UUID
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict


class CitizenRegister(BaseModel):
    phone: str = Field(..., description="Phone number starting with +8801 or 01")
    password: str = Field(..., min_length=8, description="Minimum 8 character password")
    full_name_en: str = Field(..., min_length=3, max_length=100)
    full_name_bn: str = Field(..., min_length=3, max_length=100)
    nid: str | None = None
    brn: str | None = None
    date_of_birth: date
    ward_number: int = Field(..., ge=1, le=9)
    village: str = Field(..., min_length=2, max_length=100)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        # Match standard BD mobile prefixes
        pattern = r"^(?:\+88)?01[3-9]\d{8}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid Bangladesh phone number format. Must start with +8801 or 01.")
        return v

    @field_validator("nid")
    @classmethod
    def validate_nid(cls, v: str | None) -> str | None:
        if v:
            if not re.match(r"^\d{10}$|^\d{17}$", v):
                raise ValueError("National ID (NID) must be exactly 10 or 17 digits.")
        return v

    @field_validator("brn")
    @classmethod
    def validate_brn(cls, v: str | None) -> str | None:
        if v:
            if not re.match(r"^\d{17}$", v):
                raise ValueError("Birth Registration Number (BRN) must be exactly 17 digits.")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob_future(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return v

    @model_validator(mode="after")
    def check_nid_or_brn(self) -> "CitizenRegister":
        if not self.nid and not self.brn:
            raise ValueError("Either National ID (NID) or Birth Registration Number (BRN) must be provided.")
        
        # Calculate age
        today = date.today()
        age = today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )

        if self.nid and age < 18:
            raise ValueError("NID registration requires the citizen to be at least 18 years old.")
        return self


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    full_name_en: str
    full_name_bn: str
    nid: str | None
    brn: str | None
    date_of_birth: date
    ward_number: int
    village: str
    profile_picture_url: str | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    phone: str
    role: str
    created_at: datetime
    profile: ProfileResponse | None = None


class UserLogin(BaseModel):
    phone: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class PasswordResetRequest(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        pattern = r"^(?:\+88)?01[3-9]\d{8}$"
        if not re.match(pattern, value):
            raise ValueError("Enter a valid Bangladesh mobile number.")
        return value


class PasswordResetConfirm(BaseModel):
    reset_token: str
    new_password: str = Field(..., min_length=8)
