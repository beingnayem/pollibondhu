import os
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.user import User
from app.models.profile import Profile
from app.schemas.auth import UserResponse
from app.schemas.profile import PasswordChange, ProfileUpdate
from app.api.deps import get_current_active_user
from app.core.exceptions import ValidationError
from app.core.security import hash_password, verify_password

router = APIRouter()

STATIC_DIR = "static/profile_pictures"


@router.get("", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_active_user)):
    """
    Retrieves the authenticated citizen's profile. Enforces ownership
    implicitly by loading current_user.
    """
    return current_user


@router.put("", response_model=UserResponse)
def update_profile(
    profile_in: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Updates the authenticated citizen's profile attributes (immutability
    of NID, BRN, and DOB is enforced via schema definition).
    """
    profile = current_user.profile
    if not profile:
        raise ValidationError("Profile not found for this user.")

    # Apply updates if provided
    if profile_in.full_name_en is not None:
        profile.full_name_en = profile_in.full_name_en
    if profile_in.full_name_bn is not None:
        profile.full_name_bn = profile_in.full_name_bn
    if profile_in.ward_number is not None:
        profile.ward_number = profile_in.ward_number
    if profile_in.village is not None:
        profile.village = profile_in.village

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/change-password")
def change_password(
    password_in: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Changes the authenticated user's password after verifying the current one."""
    if not verify_password(password_in.current_password, current_user.password_hash):
        raise ValidationError(
            message="Your current password is incorrect.",
            code="CURRENT_PASSWORD_INCORRECT",
        )
    if verify_password(password_in.new_password, current_user.password_hash):
        raise ValidationError(
            message="Choose a new password that is different from your current password.",
            code="PASSWORD_UNCHANGED",
        )

    current_user.password_hash = hash_password(password_in.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password changed successfully."}


@router.post("/picture", response_model=UserResponse)
def upload_profile_picture(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Uploads and saves a profile picture for the authenticated citizen,
    storing it securely in static volumes.
    """
    # 1. Validate file extension
    allowed_extensions = {".jpg", ".jpeg", ".png"}
    _, ext = os.path.splitext(file.filename)
    if ext.lower() not in allowed_extensions:
        raise ValidationError(
            message="Only image files (.jpg, .jpeg, .png) are permitted.",
            code="INVALID_FILE_TYPE"
        )

    # 2. Enforce file size limit (max 2MB)
    max_size_bytes = 2 * 1024 * 1024  # 2MB
    contents = file.file.read(max_size_bytes + 1)
    if len(contents) > max_size_bytes:
        raise ValidationError(
            message="File size exceeds the 2MB limit.",
            code="FILE_TOO_LARGE"
        )
    # Reset file pointer
    file.file.seek(0)

    # 3. Create static directories
    os.makedirs(STATIC_DIR, exist_ok=True)

    # 4. Generate unique filename based on user UUID
    filename = f"profile_{current_user.id}{ext.lower()}"
    filepath = os.path.join(STATIC_DIR, filename)

    # 5. Save the file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 6. Save path to database
    url_path = f"/api/static/profile_pictures/{filename}"
    profile = current_user.profile
    if not profile:
        raise ValidationError("Profile not found.")
    profile.profile_picture_url = url_path
    
    db.commit()
    db.refresh(current_user)
    return current_user
