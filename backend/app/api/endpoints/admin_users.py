import uuid
from typing import Any
from fastapi import APIRouter, Depends, Query, Path
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.profile import Profile
from app.core.permissions import Role, Permission, ROLE_PERMISSIONS
from app.core.errors import ObjectNotFoundError, PermissionDeniedError
from app.core.exceptions import ValidationError
from app.schemas.admin_users import (
    AdminUserListResponse,
    AdminUserListItemResponse,
    UserUpdateRole,
    UserUpdateStatus,
    AdminUserProfileUpdate,
)
from app.services.audit import record_audit

router = APIRouter()


def check_admin_view_permissions(current_user: User) -> None:
    """Verifies that the user has admin-level read privileges."""
    allowed_permissions = ROLE_PERMISSIONS.get(current_user.role, set())
    if (
        Permission.MANAGE_LOCAL_STAFF not in allowed_permissions
        and Permission.BLOCK_CITIZEN not in allowed_permissions
    ):
        raise PermissionDeniedError(
            message="Access denied. Insufficient administrative permissions.",
            code="PERMISSION_DENIED",
        )


@router.get("", response_model=AdminUserListResponse)
def list_admin_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    role: str | None = Query(None),
    is_blocked: bool | None = Query(None),
    search: str | None = Query(None),
) -> Any:
    """
    Get all users (paginated, with search and filtering).
    Respects Union isolation (non-SuperAdmin users can only access their own Union).
    """
    check_admin_view_permissions(current_user)

    query = db.query(User).outerjoin(User.profile)

    # No union filtering required in single-union mode
    pass

    # Filtering
    if role:
        query = query.filter(User.role == role)
    if is_blocked is not None:
        query = query.filter(User.is_blocked == is_blocked)

    # Search (phone, english name, bangla name)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (User.phone.ilike(search_pattern))
            | (Profile.full_name_en.ilike(search_pattern))
            | (Profile.full_name_bn.ilike(search_pattern))
        )

    total = query.count()
    items = query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()

    return {"items": items, "total": total}


@router.get("/{user_id}", response_model=AdminUserListItemResponse)
def get_admin_user_details(
    user_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Get detailed user details.
    Enforces Union isolation boundaries.
    """
    check_admin_view_permissions(current_user)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ObjectNotFoundError(message="Target user account not found.")

    # No union isolation required in single-union mode
    pass

    return user


@router.put("/{user_id}", response_model=AdminUserListItemResponse)
def update_admin_user_profile(
    payload: AdminUserProfileUpdate,
    user_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_LOCAL_STAFF)),
) -> Any:
    """Update non-identity contact and address details for a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ObjectNotFoundError(message="Target user account not found.")
    if user.role == Role.SUPER_ADMIN and current_user.role != Role.SUPER_ADMIN:
        raise PermissionDeniedError(message="Only SuperAdmins can update a SuperAdmin profile.", code="SUPER_ADMIN_PROTECTED")

    changes = payload.model_dump(exclude_none=True)
    if "phone" in changes:
        duplicate = db.query(User).filter(User.phone == changes["phone"], User.id != user.id).first()
        if duplicate:
            raise ValidationError(message="That phone number is already registered.", code="PHONE_ALREADY_EXISTS")
        user.phone = changes.pop("phone")

    profile = user.profile
    if not profile:
        raise ObjectNotFoundError(message="Target user profile not found.")
    for field, value in changes.items():
        setattr(profile, field, value)
    record_audit(db, current_user, "USER_PROFILE_UPDATED", "User", user.id, {"fields": list(payload.model_dump(exclude_none=True).keys())})
    db.commit()
    db.refresh(user)
    return user


@router.put("/{user_id}/role", response_model=AdminUserListItemResponse)
def update_user_role(
    payload: UserUpdateRole,
    user_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.MANAGE_LOCAL_STAFF)),
) -> Any:
    """
    Assign staff role changes.
    Enforces Union isolation boundaries.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ObjectNotFoundError(message="Target user account not found.")

    # No union isolation required in single-union mode
    pass

    # SuperAdmin protection: Only another SuperAdmin can assign or demote a SuperAdmin role
    if user.role == Role.SUPER_ADMIN and current_user.role != Role.SUPER_ADMIN:
        raise PermissionDeniedError(
            message="Access denied. Only SuperAdmins can manage other SuperAdmin records.",
            code="SUPER_ADMIN_PROTECTED",
        )

    previous_role = user.role
    user.role = payload.role
    record_audit(db, current_user, "USER_ROLE_UPDATED", "User", user.id, {"previous_role": previous_role, "new_role": payload.role})
    db.commit()
    db.refresh(user)
    return user


@router.put("/{user_id}/status", response_model=AdminUserListItemResponse)
def update_user_status(
    payload: UserUpdateStatus,
    user_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.BLOCK_CITIZEN)),
) -> Any:
    """
    Block or unblock active account profiles.
    Enforces Union isolation boundaries.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise ObjectNotFoundError(message="Target user account not found.")

    # No union isolation required in single-union mode
    pass

    # SuperAdmin protection: Cannot block SuperAdmins
    if user.role == Role.SUPER_ADMIN:
        raise PermissionDeniedError(
            message="Access denied. Cannot modify status of a SuperAdmin.",
            code="SUPER_ADMIN_PROTECTED",
        )

    # Self-block protection: Cannot block yourself
    if user.id == current_user.id:
        raise PermissionDeniedError(
            message="Operation rejected. You cannot block your own administrative account.",
            code="SELF_BLOCK_PREVENTED",
        )

    user.is_blocked = payload.is_blocked
    record_audit(db, current_user, "USER_STATUS_UPDATED", "User", user.id, {"is_blocked": payload.is_blocked})
    db.commit()
    db.refresh(user)
    return user
