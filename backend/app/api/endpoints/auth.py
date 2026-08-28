import uuid
from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from datetime import datetime, timezone
from app.db.session import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.union import Union
from app.schemas.auth import (
    CitizenRegister,
    UserResponse,
    UserLogin,
    TokenResponse,
    RefreshTokenRequest,
    PasswordResetRequest,
    PasswordResetConfirm,
)
from app.core.exceptions import ValidationError
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    blacklist_token,
    is_token_blacklisted,
    create_password_reset_token,
)
from app.core.config import settings
from app.api.deps import get_current_active_user, reusable_oauth2

router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_citizen(register_in: CitizenRegister, db: Session = Depends(get_db)):
    """
    Registers a new citizen with their personal details, NID/BRN details,
    and associated Union.
    """
    # 2. Check duplicate phone number
    existing_user = db.query(User).filter(User.phone == register_in.phone).first()
    if existing_user:
        raise ValidationError(
            message="A user with this phone number is already registered.",
            code="PHONE_ALREADY_EXISTS"
        )

    # 3. Check duplicate NID
    if register_in.nid:
        existing_nid = db.query(Profile).filter(Profile.nid == register_in.nid).first()
        if existing_nid:
            raise ValidationError(
                message="A citizen with this National ID (NID) is already registered.",
                code="NID_ALREADY_EXISTS"
            )

    # 4. Check duplicate BRN
    if register_in.brn:
        existing_brn = db.query(Profile).filter(Profile.brn == register_in.brn).first()
        if existing_brn:
            raise ValidationError(
                message="A citizen with this Birth Registration Number (BRN) is already registered.",
                code="BRN_ALREADY_EXISTS"
            )

    # 5. Create User
    new_user = User(
        phone=register_in.phone,
        password_hash=hash_password(register_in.password),
        role="Citizen"
    )
    db.add(new_user)
    db.flush()  # Generate user ID to bind profile

    # 6. Create Profile
    new_profile = Profile(
        user_id=new_user.id,
        full_name_en=register_in.full_name_en,
        full_name_bn=register_in.full_name_bn,
        nid=register_in.nid,
        brn=register_in.brn,
        date_of_birth=register_in.date_of_birth,
        ward_number=register_in.ward_number,
        village=register_in.village
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.post("/login", response_model=TokenResponse)
def login(login_in: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticates user credentials and outputs access & refresh token structures.
    """
    user = db.query(User).filter(User.phone == login_in.phone).first()
    if not user or not verify_password(login_in.password, user.password_hash):
        raise ValidationError(
            message="Incorrect phone number or password.",
            code="INVALID_CREDENTIALS"
        )
        
    if user.is_blocked:
        raise ValidationError(
            message="Your account is blocked. Please contact the Union Administrator.",
            code="USER_BLOCKED"
        )

    return {
        "access_token": create_access_token(user.id),
        "refresh_token": create_refresh_token(user.id),
        "token_type": "bearer"
    }


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(refresh_in: RefreshTokenRequest, db: Session = Depends(get_db)):
    """
    Exchanges an active refresh token for a new access token.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # Reject blacklisted refresh tokens immediately
    if is_token_blacklisted(refresh_in.refresh_token):
        raise credentials_exception

    try:
        payload = jwt.decode(
            refresh_in.refresh_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")

        if user_id is None or token_type != "refresh":
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    import uuid
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_uuid).first()
    if user is None:
        raise credentials_exception

    if user.is_blocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is blocked."
        )

    # Issue new access token, keeping the same refresh token
    return {
        "access_token": create_access_token(user.id),
        "refresh_token": refresh_in.refresh_token,
        "token_type": "bearer"
    }


@router.post("/logout")
def logout(
    logout_in: RefreshTokenRequest,
    current_user: User = Depends(get_current_active_user),
    token: str = Depends(reusable_oauth2)
):
    """
    Revokes the current session by blacklisting both the access token and the refresh token.
    """
    now = int(datetime.now(timezone.utc).timestamp())

    # 1. Blacklist access token
    try:
        payload_access = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        exp_access = payload_access.get("exp", 0)
        blacklist_token(token, exp_access - now)
    except JWTError:
        pass

    # 2. Blacklist refresh token
    try:
        payload_refresh = jwt.decode(logout_in.refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        exp_refresh = payload_refresh.get("exp", 0)
        blacklist_token(logout_in.refresh_token, exp_refresh - now)
    except JWTError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid refresh token")

    return {"message": "Successfully logged out and session revoked."}


@router.post("/password-reset/request")
def request_password_reset(request_in: PasswordResetRequest, db: Session = Depends(get_db)):
    """
    Initiates a password reset request. Generates a secure, short-lived reset token.
    Always returns a successful message and identical token structure (real or mock)
    to prevent user account enumeration.
    """
    user = db.query(User).filter(User.phone == request_in.phone).first()

    if user:
        token = create_password_reset_token(user.id)
    else:
        # Generate a dummy UUID and sign a valid-looking dummy token to prevent timing & enumeration attacks
        dummy_id = uuid.uuid4()
        token = create_password_reset_token(dummy_id)

    return {
        "message": "If the phone number is registered, a password reset token has been issued.",
        "reset_token": token
    }


@router.post("/password-reset/confirm")
def confirm_password_reset(confirm_in: PasswordResetConfirm, db: Session = Depends(get_db)):
    """
    Completes the password reset process by verifying the token and applying
    the new password. Employs constant-time fake operations for dummy tokens
    to prevent timing attacks.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid or expired password reset token",
    )

    # Reject blacklisted reset tokens immediately
    if is_token_blacklisted(confirm_in.reset_token):
        raise credentials_exception

    try:
        payload = jwt.decode(
            confirm_in.reset_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        user_id: str = payload.get("sub")
        token_type: str = payload.get("type")

        if user_id is None or token_type != "password_reset":
            raise credentials_exception
        exp = payload.get("exp", 0)

    except JWTError:
        raise credentials_exception

    import uuid
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_uuid).first()

    if user:
        # Update user password
        user.password_hash = hash_password(confirm_in.new_password)
        db.commit()

        # Blacklist the reset token so it cannot be used again
        now = int(datetime.now(timezone.utc).timestamp())
        blacklist_token(confirm_in.reset_token, exp - now)
    else:
        # Prevent timing attacks by executing a dummy bcrypt hash matching the real hashing duration
        hash_password("dummy_password_verification_speed_matching")

    return {"message": "Password has been successfully reset."}
