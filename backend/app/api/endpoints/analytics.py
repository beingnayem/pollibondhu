from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api import deps
from app.core.exceptions import PermissionDeniedError
from app.core.permissions import Role
from app.db.session import get_db
from app.models.announcement import Announcement
from app.models.appointment import Appointment
from app.models.application import ServiceApplication
from app.models.complaint import Complaint
from app.models.payment import Payment
from app.models.profile import Profile
from app.models.service import ServiceForm
from app.models.shomaj import ShomajBookmark, ShomajComment, ShomajLike, ShomajPost
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverview,
    ComplaintAnalytics,
    EngagementAnalytics,
    ServiceAnalyticsItem,
    WardAnalyticsItem,
)

router = APIRouter()
ADMIN_ROLES = {
    Role.SUPER_ADMIN,
    Role.UNION_ADMIN,
    Role.SERVICE_OFFICER,
    Role.AGRI_OFFICER,
    Role.MODERATOR,
    Role.CONTENT_MANAGER,
}
PENDING_APPLICATION_STATUSES = {
    "Submitted",
    "Payment Pending",
    "Payment Verification Pending",
    "Payment Rejected",
    "Under Review",
    "Awaiting Signature",
}


def require_admin(current_user: User = Depends(deps.get_current_active_user)) -> User:
    if current_user.role not in ADMIN_ROLES:
        raise PermissionDeniedError(message="Administrative permissions required.")
    return current_user


def grouped_counts(db: Session, column: Any) -> list[dict]:
    rows = db.query(column, func.count()).group_by(column).order_by(column).all()
    return [{"key": str(key), "count": count} for key, count in rows]


@router.get("/overview", response_model=AnalyticsOverview)
def get_overview(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> AnalyticsOverview:
    pending_filter = ServiceApplication.current_status.in_(PENDING_APPLICATION_STATUSES)
    recent_rows = (
        db.query(ServiceApplication, Profile.full_name_en, ServiceForm.title_en)
        .join(Profile, Profile.user_id == ServiceApplication.citizen_id, isouter=True)
        .join(ServiceForm, ServiceForm.id == ServiceApplication.form_id, isouter=True)
        .order_by(ServiceApplication.created_at.desc())
        .limit(8)
        .all()
    )
    recent_applications = [
        {
            "id": str(application.id),
            "tracking_id": application.tracking_id,
            "citizen_name": citizen_name or "Unknown citizen",
            "service_name": service_name or "Unknown service",
            "status": application.current_status,
            "created_at": application.created_at.isoformat(),
        }
        for application, citizen_name, service_name in recent_rows
    ]
    return AnalyticsOverview(
        total_citizens=db.query(User).filter(User.role == Role.CITIZEN).count(),
        applications=db.query(ServiceApplication).count(),
        pending_applications=db.query(ServiceApplication).filter(pending_filter).count(),
        payments=db.query(Payment).count(),
        complaints=db.query(Complaint).count(),
        announcements=db.query(Announcement).count(),
        appointments=db.query(Appointment).count(),
        recent_applications=recent_applications,
    )


@router.get("/services", response_model=list[ServiceAnalyticsItem])
def get_service_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> list[ServiceAnalyticsItem]:
    services = db.query(ServiceForm).order_by(ServiceForm.created_at.desc()).all()
    results = []
    for service in services:
        applications = db.query(ServiceApplication).filter(ServiceApplication.form_id == service.id).all()
        payments = (
            db.query(func.coalesce(func.sum(Payment.amount), 0))
            .join(ServiceApplication, ServiceApplication.id == Payment.application_id)
            .filter(ServiceApplication.form_id == service.id, Payment.status.in_(["Verified", "VERIFIED"]))
            .scalar()
        )
        results.append(ServiceAnalyticsItem(
            service_id=str(service.id),
            title_en=service.title_en,
            title_bn=service.title_bn,
            is_active=service.is_active,
            applications=len(applications),
            pending_applications=sum(a.current_status in PENDING_APPLICATION_STATUSES for a in applications),
            issued_applications=sum(a.current_status == "Issued" for a in applications),
            revenue=float(payments or 0),
        ))
    return results


@router.get("/complaints", response_model=ComplaintAnalytics)
def get_complaint_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> ComplaintAnalytics:
    return ComplaintAnalytics(
        total=db.query(Complaint).count(),
        by_status=grouped_counts(db, Complaint.status),
        by_category=grouped_counts(db, Complaint.category),
        by_priority=grouped_counts(db, Complaint.priority),
    )


@router.get("/wards", response_model=list[WardAnalyticsItem])
def get_ward_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> list[WardAnalyticsItem]:
    citizen_rows = db.query(Profile.ward_number, func.count()).join(User, User.id == Profile.user_id).filter(User.role == Role.CITIZEN).group_by(Profile.ward_number).all()
    application_rows = db.query(Profile.ward_number, func.count()).join(ServiceApplication, ServiceApplication.citizen_id == Profile.user_id).group_by(Profile.ward_number).all()
    complaint_rows = db.query(Complaint.ward_number, func.count()).group_by(Complaint.ward_number).all()
    appointment_rows = db.query(Profile.ward_number, func.count()).join(Appointment, Appointment.citizen_id == Profile.user_id).group_by(Profile.ward_number).all()
    post_rows = db.query(ShomajPost.ward_number, func.count()).group_by(ShomajPost.ward_number).all()

    def to_map(rows: list[tuple]) -> dict[int, int]:
        return {int(key): count for key, count in rows if key is not None}

    maps = [to_map(rows) for rows in (citizen_rows, application_rows, complaint_rows, appointment_rows, post_rows)]
    return [WardAnalyticsItem(
        ward_number=ward,
        citizens=maps[0].get(ward, 0),
        applications=maps[1].get(ward, 0),
        complaints=maps[2].get(ward, 0),
        appointments=maps[3].get(ward, 0),
        posts=maps[4].get(ward, 0),
    ) for ward in range(1, 10)]


@router.get("/engagement", response_model=EngagementAnalytics)
def get_engagement_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> EngagementAnalytics:
    citizen_ids = {row[0] for row in db.query(User.id).filter(User.role == Role.CITIZEN).all()}
    active_ids = set(row[0] for row in db.query(ShomajPost.user_id).distinct().all()) & citizen_ids
    active_ids.update(set(row[0] for row in db.query(ShomajLike.user_id).distinct().all()) & citizen_ids)
    active_ids.update(set(row[0] for row in db.query(ShomajComment.user_id).distinct().all()) & citizen_ids)
    active_ids.update(set(row[0] for row in db.query(ShomajBookmark.user_id).distinct().all()) & citizen_ids)
    citizen_count = len(citizen_ids)
    return EngagementAnalytics(
        posts=db.query(ShomajPost).filter(ShomajPost.is_hidden.is_(False)).count(),
        likes=db.query(ShomajLike).count(),
        comments=db.query(ShomajComment).count(),
        bookmarks=db.query(ShomajBookmark).count(),
        active_citizens=len(active_ids),
        participation_rate=round((len(active_ids) / citizen_count) * 100, 2) if citizen_count else 0,
    )
