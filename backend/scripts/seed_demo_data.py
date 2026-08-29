#!/usr/bin/env python3
"""Idempotently seed representative Furfuri Nagar demo data.

Use only in a controlled environment. Existing rows are preserved and matching
demo records are not duplicated.
"""

import os
import sys
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.permissions import Role
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.announcement import Announcement
from app.models.application import ApplicationStatusHistory, ServiceApplication
from app.models.appointment import Appointment, OfficerAvailability
from app.models.certificate import Certificate
from app.models.complaint import Complaint, ComplaintTimeline
from app.models.crop import Crop
from app.models.emergency_contact import EmergencyContact
from app.models.event import Event, EventRegistration
from app.models.ngo import Ngo
from app.models.notification import UserNotification
from app.models.payment import Payment
from app.models.profile import Profile
from app.models.project import DevelopmentProject, ProjectTimelineUpdate
from app.models.service import (
    ServiceDocumentRequirement,
    ServiceField,
    ServiceForm,
    ServiceWorkflowStep,
)
from app.models.shomaj import ShomajComment, ShomajLike, ShomajPost
from app.models.survey import Survey, SurveyAnswer, SurveyOption, SurveyQuestion, SurveyResponse
from app.models.union import Union
from app.models.user import User


SEED_PASSWORD = os.getenv("SEED_PASSWORD")
if not SEED_PASSWORD:
    raise SystemExit("Set SEED_PASSWORD before running this production seed script.")


def get_or_create(db, model, lookup: dict, values: dict):
    instance = db.query(model).filter_by(**lookup).first()
    if instance:
        return instance, False
    instance = model(**values)
    db.add(instance)
    db.flush()
    return instance, True


def seed_user(db, phone: str, role: str, name_en: str, name_bn: str, ward: int, nid: str):
    user, _ = get_or_create(
        db,
        User,
        {"phone": phone},
        {"phone": phone, "password_hash": hash_password(SEED_PASSWORD), "role": role},
    )
    get_or_create(
        db,
        Profile,
        {"user_id": user.id},
        {
            "user_id": user.id,
            "full_name_en": name_en,
            "full_name_bn": name_bn,
            "nid": nid,
            "date_of_birth": date(1988, 1, 1),
            "ward_number": ward,
            "village": "Furfuri Nagar",
        },
    )
    return user


def main() -> None:
    db = SessionLocal()
    try:
        union, _ = get_or_create(
            db,
            Union,
            {"name_en": "Furfuri Nagar Union Parishad"},
            {
                "name_en": "Furfuri Nagar Union Parishad",
                "name_bn": "ফুরফুরি নগর ইউনিয়ন পরিষদ",
                "upazila": "Furfuri Nagar",
                "district": "Furfuri Nagar",
                "bkash_number": "01700000000",
                "nagad_number": "01800000000",
                "payment_instructions": "Send the exact service fee and enter the transaction ID.",
                "payment_screenshot_required": False,
            },
        )

        super_admin = seed_user(db, "01700000001", Role.SUPER_ADMIN, "System Super Admin", "সিস্টেম সুপার অ্যাডমিন", 1, "900000000001")
        union_admin = seed_user(db, "01700000002", Role.UNION_ADMIN, "Abbas Mia", "আব্বাস মিয়া", 1, "900000000002")
        service_officer = seed_user(db, "01700000003", Role.SERVICE_OFFICER, "Koddus Ali", "কুদ্দুস আলী", 2, "900000000003")
        agri_officer = seed_user(db, "01700000004", Role.AGRI_OFFICER, "Rahima Begum", "রহিমা বেগম", 3, "900000000004")
        moderator = seed_user(db, "01700000005", Role.MODERATOR, "Jamal Hossain", "জামাল হোসেন", 4, "900000000005")
        content_manager = seed_user(db, "01700000006", Role.CONTENT_MANAGER, "Shila Akter", "শিলা আক্তার", 5, "900000000006")
        citizen = seed_user(db, "01700000007", Role.CITIZEN, "Karim Uddin", "করিম উদ্দিন", 2, "900000000007")

        certificate_template = {
            "title_en": "Citizenship Certificate",
            "title_bn": "নাগরিকত্ব সনদ",
            "template_text_en": "This certifies that {applicant_name_en} is a resident of Furfuri Nagar Union Parishad.",
            "template_text_bn": "এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, {applicant_name_bn} ফুরফুরি নগর ইউনিয়ন পরিষদের একজন বাসিন্দা।",
            "footer_text_en": "Verify this certificate by scanning the QR code.",
            "footer_text_bn": "কিউআর কোড স্ক্যান করে এই সনদটি যাচাই করুন।",
            "chairman_name": "Abbas Mia",
            "co_chairman_name": "Koddus Ali",
        }
        form, _ = get_or_create(
            db,
            ServiceForm,
            {"title_en": "Citizenship Certificate"},
            {
                "title_en": "Citizenship Certificate",
                "title_bn": "নাগরিকত্ব সনদ",
                "fee_amount": Decimal("50.00"),
                "processing_time": "3 working days",
                "schema_definition": {"fields": ["applicant_name", "father_name", "address", "ward_number"]},
                "certificate_template": certificate_template,
                "is_active": True,
            },
        )
        # Repair the original demo template if this script is run after an
        # earlier seed version that stored an incomplete certificate schema.
        if not all((form.certificate_template or {}).get(key) for key in ("title_en", "title_bn", "template_text_en", "template_text_bn")):
            form.certificate_template = certificate_template
        get_or_create(db, ServiceField, {"form_id": form.id, "name": "applicant_name"}, {"form_id": form.id, "name": "applicant_name", "label_en": "Applicant name", "label_bn": "আবেদনকারীর নাম", "field_type": "text", "is_required": True, "order": 1})
        get_or_create(db, ServiceField, {"form_id": form.id, "name": "ward_number"}, {"form_id": form.id, "name": "ward_number", "label_en": "Ward number", "label_bn": "ওয়ার্ড নম্বর", "field_type": "number", "is_required": True, "order": 2})
        get_or_create(db, ServiceDocumentRequirement, {"form_id": form.id, "name_en": "National ID copy"}, {"form_id": form.id, "name_en": "National ID copy", "name_bn": "জাতীয় পরিচয়পত্রের কপি", "is_mandatory": True})
        get_or_create(db, ServiceWorkflowStep, {"form_id": form.id, "step_number": 1}, {"form_id": form.id, "step_number": 1, "name_en": "Officer review", "name_bn": "কর্মকর্তা পর্যালোচনা", "responsible_role": Role.SERVICE_OFFICER})

        demo_schema_snapshot = {
            "title_en": form.title_en,
            "title_bn": form.title_bn,
            "fee_amount": float(form.fee_amount),
            "processing_time": form.processing_time,
            "fields": [
                {"name": "applicant_name", "label_en": "Applicant name", "label_bn": "আবেদনকারীর নাম", "field_type": "text"},
                {"name": "ward_number", "label_en": "Ward number", "label_bn": "ওয়ার্ড নম্বর", "field_type": "number"},
            ],
            "document_requirements": [{"name_en": "National ID copy", "is_mandatory": True}],
            "workflow_steps": [{"step_number": 1, "name_en": "Officer review", "responsible_role": Role.SERVICE_OFFICER}],
        }

        application, _ = get_or_create(
            db,
            ServiceApplication,
            {"tracking_id": "FNF-DEMO-0001"},
            {
                "citizen_id": citizen.id,
                "form_id": form.id,
                "tracking_id": "FNF-DEMO-0001",
                "current_status": "Issued",
                "submitted_values": {"applicant_name": "Karim Uddin", "ward_number": 2, "address": "Furfuri Nagar"},
                "schema_snapshot": demo_schema_snapshot,
                "assigned_officer_id": service_officer.id,
            },
        )
        application.schema_snapshot = demo_schema_snapshot
        get_or_create(db, ApplicationStatusHistory, {"application_id": application.id, "new_status": "Issued"}, {"application_id": application.id, "old_status": "Approved", "new_status": "Issued", "comment": "Demo certificate issued", "changed_by": union_admin.id})
        get_or_create(db, Payment, {"transaction_id": "FNF-DEMO-TX-0001"}, {"application_id": application.id, "method": "bKash", "amount": Decimal("50.00"), "transaction_id": "FNF-DEMO-TX-0001", "status": "Verified", "verified_by": union_admin.id, "verified_at": datetime.now(timezone.utc)})
        get_or_create(db, Certificate, {"certificate_number": "FNF-CERT-0001"}, {"application_id": application.id, "certificate_number": "FNF-CERT-0001", "verification_token": "furfuri-demo-verify-0001", "issued_by_id": union_admin.id, "is_active": True})

        get_or_create(db, Announcement, {"title_en": "Welcome to Furfuri Nagar Digital Services"}, {"title_en": "Welcome to Furfuri Nagar Digital Services", "title_bn": "ফুরফুরি নগর ডিজিটাল সেবায় স্বাগতম", "content_en": "Apply for Union Parishad services online and track your applications.", "content_bn": "অনলাইনে ইউনিয়ন পরিষদের সেবার জন্য আবেদন করুন এবং আবেদনের অগ্রগতি দেখুন।", "status": "Published", "target_type": "All", "author_id": content_manager.id})
        get_or_create(db, EmergencyContact, {"name_en": "Furfuri Nagar Union Helpline"}, {"name_en": "Furfuri Nagar Union Helpline", "name_bn": "ফুরফুরি নগর ইউনিয়ন হেল্পলাইন", "phone": "01700000000", "category": "Union Helpline", "is_active": True})
        get_or_create(db, Crop, {"name_en": "Aman Rice"}, {"name_en": "Aman Rice", "name_bn": "আমন ধান", "season_en": "Kharif-2", "season_bn": "খরিপ-২", "sowing_time_en": "July to August", "sowing_time_bn": "জুলাই থেকে আগস্ট", "harvesting_time_en": "November to December", "harvesting_time_bn": "নভেম্বর থেকে ডিসেম্বর", "description_en": "A staple rice crop suitable for local conditions.", "description_bn": "স্থানীয় পরিবেশের জন্য উপযোগী প্রধান ধান ফসল।"})

        event, _ = get_or_create(db, Event, {"title_en": "Open Budget Meeting 2026"}, {"title_en": "Open Budget Meeting 2026", "title_bn": "উন্মুক্ত বাজেট সভা ২০২৬", "description_en": "Community discussion on the annual Union budget.", "description_bn": "বার্ষিক ইউনিয়ন বাজেট নিয়ে জনসাধারণের আলোচনা।", "event_date": datetime.now(timezone.utc) + timedelta(days=14), "location_en": "Union Parishad Hall", "location_bn": "ইউনিয়ন পরিষদ হল", "max_participants": 150, "is_active": True})
        get_or_create(db, EventRegistration, {"event_id": event.id, "user_id": citizen.id}, {"event_id": event.id, "user_id": citizen.id})

        project, _ = get_or_create(db, DevelopmentProject, {"title_en": "Village Road Improvement"}, {"title_en": "Village Road Improvement", "title_bn": "গ্রামীণ সড়ক উন্নয়ন", "description_en": "Improving the main road connecting wards 1 and 2.", "description_bn": "১ ও ২ নম্বর ওয়ার্ড সংযোগকারী প্রধান সড়কের উন্নয়ন।", "budget": 2500000, "location_en": "Ward 1–2", "location_bn": "ওয়ার্ড ১–২", "start_date": datetime.now(timezone.utc) - timedelta(days=30), "end_date": datetime.now(timezone.utc) + timedelta(days=90), "status": "ONGOING", "progress": 35, "contractor_name_en": "Furfuri Builders", "contractor_name_bn": "ফুরফুরি বিল্ডার্স"})
        get_or_create(db, ProjectTimelineUpdate, {"project_id": project.id, "update_title_en": "Work started"}, {"project_id": project.id, "update_title_en": "Work started", "update_title_bn": "কাজ শুরু", "update_description_en": "Base preparation completed.", "update_description_bn": "ভিত্তি প্রস্তুতির কাজ সম্পন্ন হয়েছে।", "progress": 35})
        get_or_create(db, Ngo, {"name_en": "Furfuri Community Welfare Society"}, {"name_en": "Furfuri Community Welfare Society", "name_bn": "ফুরফুরি কমিউনিটি ওয়েলফেয়ার সোসাইটি", "category": "Community Development", "description_en": "Supports local education and livelihoods.", "description_bn": "স্থানীয় শিক্ষা ও জীবিকায় সহায়তা করে।", "phone": "01800000001", "email": "contact@example.test", "office_address_en": "Furfuri Nagar", "office_address_bn": "ফুরফুরি নগর", "contact_person_en": "Shila Akter", "contact_person_bn": "শিলা আক্তার", "is_active": True})

        complaint, _ = get_or_create(db, Complaint, {"title": "Drainage maintenance needed"}, {"citizen_id": citizen.id, "title": "Drainage maintenance needed", "description": "Drainage near the market requires cleaning before the rainy season.", "category": "Infrastructure", "location": "Furfuri Nagar Market", "ward_number": 2, "priority": "Medium", "status": "IN_PROGRESS", "assigned_officer_id": service_officer.id})
        get_or_create(db, ComplaintTimeline, {"complaint_id": complaint.id, "status": "IN_PROGRESS"}, {"complaint_id": complaint.id, "status": "IN_PROGRESS", "notes": "Assigned for inspection.", "actor_id": service_officer.id})

        post, _ = get_or_create(db, ShomajPost, {"content": "Welcome to the Furfuri Nagar community board."}, {"user_id": citizen.id, "ward_number": 2, "content": "Welcome to the Furfuri Nagar community board.", "category": "General"})
        get_or_create(db, ShomajLike, {"post_id": post.id, "user_id": union_admin.id}, {"post_id": post.id, "user_id": union_admin.id})
        get_or_create(db, ShomajComment, {"post_id": post.id, "user_id": union_admin.id, "content": "Thank you for joining."}, {"post_id": post.id, "user_id": union_admin.id, "content": "Thank you for joining."})

        survey, _ = get_or_create(db, Survey, {"title_en": "Priority service survey"}, {"title_en": "Priority service survey", "title_bn": "অগ্রাধিকার সেবা জরিপ", "description_en": "Help us identify the next priority service.", "description_bn": "পরবর্তী অগ্রাধিকার সেবা নির্ধারণে সহায়তা করুন।", "is_active": True, "expires_at": datetime.now(timezone.utc) + timedelta(days=30)})
        question, _ = get_or_create(db, SurveyQuestion, {"survey_id": survey.id, "question_text_en": "Which service should be improved first?"}, {"survey_id": survey.id, "question_text_en": "Which service should be improved first?", "question_text_bn": "কোন সেবাটি আগে উন্নত করা উচিত?"})
        option, _ = get_or_create(db, SurveyOption, {"question_id": question.id, "option_text_en": "Certificate services"}, {"question_id": question.id, "option_text_en": "Certificate services", "option_text_bn": "সনদ সেবা"})
        response, _ = get_or_create(db, SurveyResponse, {"survey_id": survey.id, "user_id": citizen.id}, {"survey_id": survey.id, "user_id": citizen.id})
        get_or_create(db, SurveyAnswer, {"response_id": response.id, "question_id": question.id}, {"response_id": response.id, "question_id": question.id, "option_id": option.id})

        get_or_create(db, OfficerAvailability, {"officer_id": agri_officer.id, "day_of_week": 0}, {"officer_id": agri_officer.id, "day_of_week": 0, "start_time": time(9, 0), "end_time": time(15, 0), "slot_duration_minutes": 30, "is_active": True})
        get_or_create(db, Appointment, {"officer_id": agri_officer.id, "appointment_date": date.today() + timedelta(days=7), "time_slot_start": time(10, 0)}, {"officer_id": agri_officer.id, "citizen_id": citizen.id, "appointment_date": date.today() + timedelta(days=7), "time_slot_start": time(10, 0), "time_slot_end": time(10, 30), "topic": "Aman rice cultivation advice", "citizen_notes": "Need advice on seed selection.", "status": "CONFIRMED"})
        get_or_create(db, UserNotification, {"user_id": citizen.id, "message_en": "Your demo citizenship certificate is ready."}, {"user_id": citizen.id, "message_en": "Your demo citizenship certificate is ready.", "message_bn": "আপনার ডেমো নাগরিকত্ব সনদ প্রস্তুত।", "redirect_url": "/certificates"})

        db.commit()
        print("Demo data seeded successfully.")
        print("Demo login phones: 01700000001–01700000007")
        print("Roles: SuperAdmin, UnionAdmin, ServiceOfficer, AgricultureOfficer, Moderator, ContentManager, Citizen")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
