from fastapi import APIRouter
from app.api.endpoints import (
    health, auth, profile, unions, admin_users, shomaj, complaints, services,
    applications, payments, certificates, announcements, notifications, crops, appointments, weather, ngos, emergency_contacts, events, surveys, projects, search, analytics, audit_logs
)

api_router = APIRouter()

# Include endpoints
api_router.include_router(health.router, tags=["health"])
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(profile.router, prefix="/profile", tags=["profile"])
api_router.include_router(unions.router, prefix="/unions", tags=["unions"])
api_router.include_router(admin_users.router, prefix="/admin/users", tags=["admin-users"])
api_router.include_router(shomaj.router, prefix="/shomaj/posts", tags=["shomaj"])
api_router.include_router(complaints.router, prefix="/complaints", tags=["complaints"])
api_router.include_router(services.router, prefix="/services", tags=["services"])
api_router.include_router(applications.router, prefix="/applications", tags=["applications"])
api_router.include_router(payments.router, prefix="/payments", tags=["payments"])
api_router.include_router(certificates.router, prefix="/certificates", tags=["certificates"])
api_router.include_router(announcements.router, prefix="/announcements", tags=["announcements"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
api_router.include_router(crops.router, prefix="/crops", tags=["crops"])
api_router.include_router(appointments.router, prefix="/appointments", tags=["appointments"])
api_router.include_router(weather.router, prefix="/weather", tags=["weather"])
api_router.include_router(ngos.router, prefix="/ngos", tags=["ngos"])
api_router.include_router(emergency_contacts.router, prefix="/emergency-contacts", tags=["emergency-contacts"])
api_router.include_router(events.router, prefix="/events", tags=["events"])
api_router.include_router(surveys.router, prefix="/surveys", tags=["surveys"])
api_router.include_router(projects.router, prefix="/projects", tags=["projects"])
api_router.include_router(search.router, prefix="/search", tags=["search"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
api_router.include_router(audit_logs.router, prefix="/audit-logs", tags=["audit-logs"])
