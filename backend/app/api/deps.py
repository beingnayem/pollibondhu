import uuid
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.user import User
from app.core.config import settings
from app.core.exceptions import PermissionDeniedError

from app.core.security import is_token_blacklisted

reusable_oauth2 = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login"
)


def get_current_user(
    db: Session = Depends(get_db),
    token: str = Depends(reusable_oauth2)
) -> User:
    """
    Decodes the incoming OAuth2 JWT access token, validates integrity,
    and returns the authenticated User instance.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if is_token_blacklisted(token):
        raise credentials_exception
    
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")
        
        if user_id is None or token_type != "access":
            raise credentials_exception
            
    except JWTError:
        raise credentials_exception

    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_uuid).first()
    if user is None:
        raise credentials_exception
        
    if user.is_blocked:
        raise PermissionDeniedError(
            message="Your account is blocked. Please contact the Union Administrator.",
            code="USER_BLOCKED"
        )
        
    return user


def get_current_active_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """Convenience dependency checking that the user is fully active."""
    return current_user


from typing import Any
from app.core.permissions import ROLE_PERMISSIONS


def check_permission(permission: str):
    """
    Dependency generator enforcing role-permission mapping limits on endpoints.
    """
    def dependency(current_user: User = Depends(get_current_active_user)) -> User:
        user_role = current_user.role
        allowed_permissions = ROLE_PERMISSIONS.get(user_role, set())
        if permission not in allowed_permissions:
            raise PermissionDeniedError(
                message=f"Access denied. Role '{user_role}' does not have permission '{permission}'.",
                code="PERMISSION_DENIED"
            )
        return current_user
    return dependency


def check_union_isolation(record_union_id: Any, current_user: User) -> None:
    """
    Enforces Union isolation. In a single-union mode, this is a no-op.
    """
    return


def check_role(role: str):
    """
    Dependency generator enforcing that the current user has the exact role specified.
    """
    def dependency(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role != role:
            raise PermissionDeniedError(
                message=f"Access denied. Required role: {role}.",
                code="ROLE_DENIED"
            )
        return current_user
    return dependency


def check_roles(roles: list[str]):
    """
    Dependency generator enforcing that the current user has one of the allowed roles.
    """
    def dependency(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role not in roles:
            raise PermissionDeniedError(
                message=f"Access denied. Allowed roles: {', '.join(roles)}.",
                code="ROLE_DENIED"
            )
        return current_user
    return dependency


from fastapi import Request


def check_owner_or_permission(permission: str):
    """
    Dependency generator checking if the current user is the owner of the resource
    (by matching path parameters like 'user_id' or 'id' with their own ID)
    OR has the required administrative permission.
    """
    def dependency(
        request: Request,
        current_user: User = Depends(get_current_active_user)
    ) -> User:
        # 1. Check if user has permission
        user_role = current_user.role
        allowed_permissions = ROLE_PERMISSIONS.get(user_role, set())
        if permission in allowed_permissions:
            return current_user
            
        # 2. Check if user is the owner via request path params
        path_params = request.path_params
        owner_id = path_params.get("user_id") or path_params.get("id")
        if owner_id and str(current_user.id) == str(owner_id):
            return current_user
            
        # Check by phone number if applicable
        owner_phone = path_params.get("phone")
        if owner_phone and current_user.phone == str(owner_phone):
            return current_user
            
        raise PermissionDeniedError(
            message=f"Access denied. You do not own this resource and lack the '{permission}' permission.",
            code="OBJECT_AUTH_FAILED"
        )
    return dependency


from fastapi import Request

def get_current_user_optional(
    request: Request,
    db: Session = Depends(get_db)
) -> User | None:
    """
    Decodes the token from Authorization header if present,
    and returns the User. Returns None if header is missing, invalid, or expired.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    
    token = auth_header.split(" ")[1]
    if is_token_blacklisted(token):
        return None
        
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")
        
        if user_id is None or token_type != "access":
            return None
            
        user_uuid = uuid.UUID(user_id)
        user = db.query(User).filter(User.id == user_uuid).first()
        if user and not user.is_blocked:
            return user
    except Exception:
        return None
        
    return None
