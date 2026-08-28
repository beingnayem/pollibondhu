import os
import shutil
import uuid
import re
from typing import Any
from fastapi import APIRouter, Depends, UploadFile, File, status, Path
from sqlalchemy.orm import Session

from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.models.shomaj import ShomajPost, ShomajComment, ShomajBookmark, ShomajPostReport
from app.core.permissions import Permission, Role
from app.core.exceptions import ValidationError, PermissionDeniedError
from app.core.errors import ObjectNotFoundError
from app.schemas.shomaj import ShomajPostCreate, ShomajPostResponse, ShomajFeedResponse, ShomajCommentCreate, ShomajCommentResponse, ShomajPostReportCreate, ShomajPostReportResponse, ShomajPostModerate, ShomajModerationQueueResponse

router = APIRouter()

STATIC_DIR = "static/post_media"


@router.get("", response_model=ShomajFeedResponse)
def get_shomaj_posts(
    page: int = 1,
    limit: int = 10,
    category: str | None = None,
    ward_number: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Get a paginated feed of Shomaj posts filtered by category or ward.
    Excludes hidden posts for regular citizens and strictly isolates views to the user's Union.
    """
    query = db.query(ShomajPost).join(User, ShomajPost.user_id == User.id)
    
    # No union boundary required in single-union mode
    pass
    
    if current_user.role not in {Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR}:
        query = query.filter(ShomajPost.is_hidden == False)

    # Apply filters
    if category:
        query = query.filter(ShomajPost.category == category)
    if ward_number:
        query = query.filter(ShomajPost.ward_number == ward_number)

    total = query.count()
    posts = (
        query.order_by(ShomajPost.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    items = []
    for post in posts:
        profile = post.user.profile
        author_name = profile.full_name_en if profile else f"User {str(post.user.id)[:6]}"
        avatar_url = profile.profile_picture_url if profile else None
        
        from app.models.shomaj import ShomajLike, ShomajBookmark
        like_count = db.query(ShomajLike).filter(ShomajLike.post_id == post.id).count()
        is_liked = db.query(ShomajLike).filter(
            ShomajLike.post_id == post.id,
            ShomajLike.user_id == current_user.id
        ).first() is not None

        comment_count = db.query(ShomajComment).filter(ShomajComment.post_id == post.id).count()
        is_bookmarked = db.query(ShomajBookmark).filter(
            ShomajBookmark.post_id == post.id,
            ShomajBookmark.user_id == current_user.id
        ).first() is not None

        items.append({
            "id": post.id,
            "ward_number": post.ward_number,
            "content": post.content,
            "category": post.category,
            "media_url": post.media_url,
            "is_hidden": post.is_hidden,
            "created_at": post.created_at,
            "author": {
                "id": post.user.id,
                "name": author_name,
                "role": post.user.role,
                "avatar_url": avatar_url
            },
            "like_count": like_count,
            "is_liked_by_me": is_liked,
            "comment_count": comment_count,
            "is_bookmarked_by_me": is_bookmarked
        })

    import math
    pages = math.ceil(total / limit) if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }


def handle_mentions(content: str, author: User, redirect_url: str, db: Session) -> None:
    mentioned_phones = re.findall(r"@(\d{11})", content)
    unique_phones = list(set(mentioned_phones))
    if not unique_phones:
        return

    author_profile = author.profile
    author_name = author_profile.full_name_en if author_profile else f"User {str(author.id)[:6]}"

    from app.services.notification import notification_service
    for phone in unique_phones:
        target_user = db.query(User).filter(User.phone == phone).first()
        if target_user:
            # No Union isolation required in single-union mode
            pass
            # Do not notify self
            if target_user.id == author.id:
                continue

            notification_service.create_notification(
                db=db,
                user_id=target_user.id,
                message_en=f"{author_name} mentioned you in a discussion.",
                message_bn=f"{author_name} আপনাকে একটি আলোচনায় উল্লেখ করেছেন।",
                redirect_url=redirect_url
            )


@router.post("", response_model=ShomajPostResponse, status_code=status.HTTP_201_CREATED)
def create_shomaj_post(
    payload: ShomajPostCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.check_permission(Permission.POST_SHOMAJ)),
) -> Any:
    """
    Create a new discussion post on the Shomaj community board.
    Restricted to verified citizens/admin users with writing permissions.
    """
    post = ShomajPost(
        user_id=current_user.id,
        ward_number=payload.ward_number,
        content=payload.content,
        category=payload.category,
        is_hidden=False,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    handle_mentions(payload.content, current_user, f"/shomaj?post_id={post.id}", db)
    return post


@router.post("/{post_id}/media", response_model=ShomajPostResponse)
def upload_post_media(
    post_id: uuid.UUID = Path(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Uploads and saves a media file (initially images) for a Shomaj post,
    storing it securely in static volumes.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # Enforce ownership: Only the author of the post can upload media to it
    if post.user_id != current_user.id:
        raise PermissionDeniedError(
            message="Access denied. You do not own this post.",
            code="OWNERSHIP_VIOLATION"
        )

    # 1. Validate MIME type
    allowed_mimes = {"image/jpeg", "image/png", "image/gif"}
    if file.content_type not in allowed_mimes:
        raise ValidationError(
            message="Only JPEG, PNG, or GIF image MIME types are permitted.",
            code="INVALID_MIME_TYPE"
        )

    # 2. Validate file extension
    allowed_extensions = {".jpg", ".jpeg", ".png", ".gif"}
    _, ext = os.path.splitext(file.filename)
    if ext.lower() not in allowed_extensions:
        raise ValidationError(
            message="Only image files (.jpg, .jpeg, .png, .gif) are permitted.",
            code="INVALID_FILE_EXTENSION"
        )

    # 3. Enforce file size limit (max 5MB)
    max_size_bytes = 5 * 1024 * 1024  # 5MB
    contents = file.file.read(max_size_bytes + 1)
    if len(contents) > max_size_bytes:
        raise ValidationError(
            message="File size exceeds the 5MB limit.",
            code="FILE_TOO_LARGE"
        )
    # Reset file pointer
    file.file.seek(0)

    # 4. Create static directories
    os.makedirs(STATIC_DIR, exist_ok=True)

    # 5. Generate unique filename based on post UUID
    unique_filename = f"post_{post.id}_{uuid.uuid4().hex}{ext.lower()}"
    filepath = os.path.join(STATIC_DIR, unique_filename)

    # 6. Save the file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 7. Save path to database
    url_path = f"/api/static/post_media/{unique_filename}"
    post.media_url = url_path
    db.commit()
    db.refresh(post)
    return post


@router.post("/{post_id}/like", status_code=status.HTTP_200_OK)
def like_shomaj_post(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Likes a Shomaj post. Returns success status.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    from app.models.shomaj import ShomajLike
    # Check if already liked
    existing_like = db.query(ShomajLike).filter(
        ShomajLike.post_id == post_id,
        ShomajLike.user_id == current_user.id
    ).first()

    if not existing_like:
        new_like = ShomajLike(post_id=post_id, user_id=current_user.id)
        db.add(new_like)
        db.commit()

    return {"status": "success", "message": "Post liked successfully."}


@router.delete("/{post_id}/like", status_code=status.HTTP_200_OK)
def unlike_shomaj_post(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Unlikes a Shomaj post. Returns success status.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    from app.models.shomaj import ShomajLike
    # Check if like exists
    existing_like = db.query(ShomajLike).filter(
        ShomajLike.post_id == post_id,
        ShomajLike.user_id == current_user.id
    ).first()

    if existing_like:
        db.delete(existing_like)
        db.commit()

    return {"status": "success", "message": "Post unliked successfully."}


@router.post("/{post_id}/comments", response_model=ShomajCommentResponse, status_code=status.HTTP_201_CREATED)
def create_post_comment(
    payload: ShomajCommentCreate,
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Creates a comment or a nested reply under a Shomaj post.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    if payload.parent_id:
        parent = db.query(ShomajComment).filter(ShomajComment.id == payload.parent_id).first()
        if not parent:
            raise ObjectNotFoundError(message="Parent comment not found.")
        if parent.post_id != post_id:
            raise ValidationError(
                message="Parent comment belongs to another post.",
                code="PARENT_POST_MISMATCH"
            )

    comment = ShomajComment(
        post_id=post_id,
        user_id=current_user.id,
        parent_id=payload.parent_id,
        content=payload.content
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    handle_mentions(payload.content, current_user, f"/shomaj?post_id={post_id}", db)

    # Return structure matching response schema
    profile = current_user.profile
    author_name = profile.full_name_en if profile else f"User {str(current_user.id)[:6]}"
    avatar_url = profile.profile_picture_url if profile else None

    return {
        "id": comment.id,
        "post_id": comment.post_id,
        "parent_id": comment.parent_id,
        "content": comment.content,
        "created_at": comment.created_at,
        "author": {
            "id": current_user.id,
            "name": author_name,
            "role": current_user.role,
            "avatar_url": avatar_url
        },
        "replies": []
    }


@router.get("/{post_id}/comments", response_model=list[ShomajCommentResponse])
def get_post_comments(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves the comment tree (comments and nested replies) for a Shomaj post.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # Retrieve top-level comments ordered by creation time
    comments = (
        db.query(ShomajComment)
        .filter(ShomajComment.post_id == post_id, ShomajComment.parent_id == None)
        .order_by(ShomajComment.created_at.asc())
        .all()
    )

    def build_comment_response(comment: ShomajComment) -> dict:
        profile = comment.user.profile
        author_name = profile.full_name_en if profile else f"User {str(comment.user.id)[:6]}"
        avatar_url = profile.profile_picture_url if profile else None
        
        # Resolve replies sorted by creation time
        sorted_replies = sorted(comment.replies, key=lambda r: r.created_at)
        
        return {
            "id": comment.id,
            "post_id": comment.post_id,
            "parent_id": comment.parent_id,
            "content": comment.content,
            "created_at": comment.created_at,
            "author": {
                "id": comment.user.id,
                "name": author_name,
                "role": comment.user.role,
                "avatar_url": avatar_url
            },
            "replies": [build_comment_response(reply) for reply in sorted_replies]
        }

    return [build_comment_response(c) for c in comments]


@router.post("/{post_id}/bookmark", status_code=status.HTTP_200_OK)
def bookmark_shomaj_post(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Bookmarks a Shomaj post. Returns success status.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # No Union boundary required in single-union mode
    pass

    from app.models.shomaj import ShomajBookmark
    # Check if already bookmarked
    existing = db.query(ShomajBookmark).filter(
        ShomajBookmark.post_id == post_id,
        ShomajBookmark.user_id == current_user.id
    ).first()

    if not existing:
        bookmark = ShomajBookmark(post_id=post_id, user_id=current_user.id)
        db.add(bookmark)
        db.commit()

    return {"status": "success", "message": "Post bookmarked successfully."}


@router.delete("/{post_id}/bookmark", status_code=status.HTTP_200_OK)
def unbookmark_shomaj_post(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Unbookmarks a Shomaj post. Returns success status.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    from app.models.shomaj import ShomajBookmark
    existing = db.query(ShomajBookmark).filter(
        ShomajBookmark.post_id == post_id,
        ShomajBookmark.user_id == current_user.id
    ).first()

    if existing:
        db.delete(existing)
        db.commit()

    return {"status": "success", "message": "Post unbookmarked successfully."}


@router.get("/bookmarks", response_model=ShomajFeedResponse)
def get_bookmarked_posts(
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves the bookmarked posts feed of the current user.
    """
    from app.models.shomaj import ShomajBookmark
    query = (
        db.query(ShomajPost)
        .join(ShomajBookmark, ShomajBookmark.post_id == ShomajPost.id)
        .filter(ShomajBookmark.user_id == current_user.id)
    )

    total = query.count()
    posts = (
        query.order_by(ShomajBookmark.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    items = []
    for post in posts:
        profile = post.user.profile
        author_name = profile.full_name_en if profile else f"User {str(post.user.id)[:6]}"
        avatar_url = profile.profile_picture_url if profile else None
        
        from app.models.shomaj import ShomajLike, ShomajComment
        like_count = db.query(ShomajLike).filter(ShomajLike.post_id == post.id).count()
        is_liked = db.query(ShomajLike).filter(
            ShomajLike.post_id == post.id,
            ShomajLike.user_id == current_user.id
        ).first() is not None

        comment_count = db.query(ShomajComment).filter(ShomajComment.post_id == post.id).count()

        items.append({
            "id": post.id,
            "ward_number": post.ward_number,
            "content": post.content,
            "category": post.category,
            "media_url": post.media_url,
            "is_hidden": post.is_hidden,
            "created_at": post.created_at,
            "author": {
                "id": post.user.id,
                "name": author_name,
                "role": post.user.role,
                "avatar_url": avatar_url
            },
            "like_count": like_count,
            "is_liked_by_me": is_liked,
            "comment_count": comment_count,
            "is_bookmarked_by_me": True
        })

    import math
    pages = math.ceil(total / limit) if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }


@router.post("/{post_id}/report", status_code=status.HTTP_201_CREATED)
def report_shomaj_post(
    payload: ShomajPostReportCreate,
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Submit a report for a Shomaj post.
    """
    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # No Union boundary required in single-union mode
    pass

    from app.models.shomaj import ShomajPostReport
    # Check if already reported by this user
    existing_report = db.query(ShomajPostReport).filter(
        ShomajPostReport.post_id == post_id,
        ShomajPostReport.user_id == current_user.id
    ).first()

    if not existing_report:
        report = ShomajPostReport(
            post_id=post_id,
            user_id=current_user.id,
            reason=payload.reason,
            details=payload.details
        )
        db.add(report)
        db.commit()

    return {"status": "success", "message": "Post reported successfully."}


@router.get("/{post_id}/reports", response_model=list[ShomajPostReportResponse])
def get_shomaj_post_reports(
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves reports for a Shomaj post. Restricted to admins.
    """
    # Enforce Admin Role
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN]:
        raise PermissionDeniedError(message="Administrative permissions required.")

    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # No Union boundary required in single-union mode
    pass

    from app.models.shomaj import ShomajPostReport
    reports = db.query(ShomajPostReport).filter(ShomajPostReport.post_id == post_id).all()
    return reports


@router.get("/moderation-queue", response_model=ShomajModerationQueueResponse)
def get_moderation_queue(
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Retrieves reported posts inside the moderator's Union.
    """
    # Role check
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR]:
        raise PermissionDeniedError(message="Administrative or moderator permissions required.")

    from app.models.shomaj import ShomajPostReport
    # Build query
    query = db.query(ShomajPost).join(ShomajPostReport, ShomajPostReport.post_id == ShomajPost.id)

    # No Union boundary required in single-union mode
    pass

    query = query.distinct()

    total = query.count()
    posts = (
        query.order_by(ShomajPost.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    items = []
    for post in posts:
        profile = post.user.profile
        author_name = profile.full_name_en if profile else f"User {str(post.user.id)[:6]}"
        avatar_url = profile.profile_picture_url if profile else None

        post_reports = db.query(ShomajPostReport).filter(ShomajPostReport.post_id == post.id).all()

        items.append({
            "id": post.id,
            "ward_number": post.ward_number,
            "content": post.content,
            "category": post.category,
            "media_url": post.media_url,
            "is_hidden": post.is_hidden,
            "created_at": post.created_at,
            "author": {
                "id": post.user.id,
                "name": author_name,
                "role": post.user.role,
                "avatar_url": avatar_url
            },
            "report_count": len(post_reports),
            "reports": [
                {
                    "id": r.id,
                    "post_id": r.post_id,
                    "user_id": r.user_id,
                    "reason": r.reason,
                    "details": r.details,
                    "created_at": r.created_at
                } for r in post_reports
            ]
        })

    import math
    pages = math.ceil(total / limit) if total > 0 else 1

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }


@router.post("/{post_id}/moderate", status_code=status.HTTP_200_OK)
def moderate_shomaj_post(
    payload: ShomajPostModerate,
    post_id: uuid.UUID = Path(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user)
) -> Any:
    """
    Moderate a post: approve (clears reports, sets is_hidden=False) or hide (sets is_hidden=True).
    """
    # Role check
    if current_user.role not in [Role.SUPER_ADMIN, Role.UNION_ADMIN, Role.MODERATOR]:
        raise PermissionDeniedError(message="Administrative or moderator permissions required.")

    post = db.query(ShomajPost).filter(ShomajPost.id == post_id).first()
    if not post:
        raise ObjectNotFoundError(message="Target post not found.")

    # No Union boundary required in single-union mode
    pass

    if payload.action == "approve":
        post.is_hidden = False
        # Clear all reports
        from app.models.shomaj import ShomajPostReport
        db.query(ShomajPostReport).filter(ShomajPostReport.post_id == post_id).delete()
        db.commit()
    elif payload.action == "hide":
        post.is_hidden = True
        db.commit()

    return {"status": "success", "message": f"Post moderated successfully with action: {payload.action}"}



