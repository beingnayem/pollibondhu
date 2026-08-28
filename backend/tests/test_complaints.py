import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from fastapi import Depends
from fastapi.testclient import TestClient
from app.main import app

# Import all models to ensure complete metadata registration
from app.models.union import Union
from app.models.user import User
from app.models.profile import Profile
from app.models.shomaj import ShomajPost, ShomajComment, ShomajLike, ShomajBookmark, ShomajPostReport
from app.models.notification import UserNotification
from app.models.complaint import Complaint, ComplaintTimeline

from app.api.deps import get_db

client = TestClient(app)


def test_complaint_model_creation_and_constraints(setup_database):
    from app.db.session import Base
    db_generator = app.dependency_overrides[get_db]()
    db: Session = next(db_generator)
    Base.metadata.create_all(bind=db.get_bind())
    try:
        import uuid
        union = db.query(Union).first()
        assert union is not None

        # Create a citizen user
        citizen = User(
            phone="01799999999",
            password_hash="mock_hash",
            role="Citizen"
        )
        db.add(citizen)
        db.commit()
        db.refresh(citizen)

        # 1. Create a valid Complaint
        complaint = Complaint(
            citizen_id=citizen.id,
            title="Road damage near bazaar",
            description="Large pothole causing traffic gridlock.",
            category="Infrastructure",
            location="Bazaar Road Corner",
            ward_number=2,
            media_url="http://example.com/pothole.jpg",
            is_anonymous=False,
            priority="High",
            status="SUBMITTED"
        )
        db.add(complaint)
        db.commit()
        db.refresh(complaint)

        # Assert successful insertion and values
        assert complaint.id is not None
        assert complaint.title == "Road damage near bazaar"
        assert complaint.priority == "High"
        assert complaint.status == "SUBMITTED"
        assert complaint.citizen.phone == "01799999999"

        # 2. Assert Priority Check Constraint
        invalid_priority_complaint = Complaint(
            citizen_id=citizen.id,
            title="Road damage",
            description="Pothole.",
            category="Infrastructure",
            ward_number=2,
            priority="SuperUrgent",  # Invalid priority
            status="SUBMITTED"
        )
        db.add(invalid_priority_complaint)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()

        # 3. Assert Status Check Constraint
        invalid_status_complaint = Complaint(
            citizen_id=citizen.id,
            title="Road damage",
            description="Pothole.",
            category="Infrastructure",
            ward_number=2,
            priority="High",
            status="UnknownStatus"  # Invalid status
        )
        db.add(invalid_status_complaint)
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()

    finally:
        db_generator.close()


def register_and_login_user(phone: str):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"20000{phone[-5:]}",
        "date_of_birth": "1990-05-15",
        "ward_number": 3,
        "village": "Test Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_payload = {
        "phone": phone,
        "password": "securepassword123"
    }
    login_response = client.post("/api/v1/auth/login", json=login_payload)
    tokens = login_response.json()
    return {"Authorization": f"Bearer {tokens['access_token']}"}


def test_complaint_submission_api(setup_database):
    # 1. Register and login citizen
    headers = register_and_login_user("01899999999")

    # 2. Submit a valid complaint
    payload = {
        "title": "Broken street lamp",
        "description": "The lamp post near the local school is broken.",
        "category": "Utilities",
        "location": "School Gate Road",
        "ward_number": 3,
        "is_anonymous": False,
        "priority": "Medium"
    }
    response = client.post("/api/v1/complaints", json=payload, headers=headers)
    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["title"] == "Broken street lamp"
    assert data["status"] == "SUBMITTED"

    # 3. Submit invalid complaint (invalid ward number) -> should fail validation (422)
    invalid_payload = payload.copy()
    invalid_payload["ward_number"] = 12
    response_invalid = client.post("/api/v1/complaints", json=invalid_payload, headers=headers)
    assert response_invalid.status_code == 422

    # 4. Submit invalid complaint (invalid priority) -> should fail validation (422)
    invalid_priority = payload.copy()
    invalid_priority["priority"] = "Extreme"
    response_priority = client.post("/api/v1/complaints", json=invalid_priority, headers=headers)
    assert response_priority.status_code == 422

    # 5. Retrieve citizen's own complaints -> should contain 1 complaint
    my_complaints_res = client.get("/api/v1/complaints/my-complaints", headers=headers)
    assert my_complaints_res.status_code == 200
    my_complaints = my_complaints_res.json()
    assert len(my_complaints) == 1
    assert my_complaints[0]["title"] == "Broken street lamp"


# Backdoors for testing
@app.post("/api/v1/test-complaints-promote/{phone}/{role}")
def mock_complaints_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


@app.post("/api/v1/test-complaints-create-union")
def mock_complaints_create_union(name_en: str, db: Session = Depends(get_db)):
    union = Union(
        name_en=name_en,
        name_bn="টেস্ট ইউনিয়ন",
        upazila="Test Upazila",
        district="Test District"
    )
    db.add(union)
    db.commit()
    db.refresh(union)
    return {"status": "success", "id": str(union.id)}


def test_complaint_timeline_and_moderation(setup_database):
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-complaints-create-union?name_en=SecondUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register:
    # - Citizen A (Union 1)
    # - Citizen B (Union 2)
    # - Union Admin 1 (Union 1)
    # - Union Admin 2 (Union 2)
    headers_citizen_a = register_and_login_user("01811111111")
    headers_citizen_b = register_and_login_user("01811111112")
    
    headers_admin1 = register_and_login_user("01811111113")
    client.post("/api/v1/test-complaints-promote/01811111113/UnionAdmin")
    
    headers_admin2 = register_and_login_user("01811111114")
    client.post("/api/v1/test-complaints-promote/01811111114/UnionAdmin")

    # Get Citizen A's user ID for notification assertions
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        user_a = db.query(User).filter(User.phone == "01811111111").first()
        assert user_a is not None
        citizen_a_id = user_a.id
    finally:
        db_gen.close()

    # 3. Citizen A submits a complaint
    complaint_res = client.post(
        "/api/v1/complaints",
        json={
            "title": "Damaged main road",
            "description": "Potholes everywhere.",
            "category": "Infrastructure",
            "ward_number": 3,
            "priority": "High"
        },
        headers=headers_citizen_a
    )
    assert complaint_res.status_code == 201
    complaint_id = complaint_res.json()["id"]

    # 4. Query timeline by Citizen A -> should succeed and contain 1 entry ("SUBMITTED")
    timeline_res = client.get(f"/api/v1/complaints/{complaint_id}/timeline", headers=headers_citizen_a)
    assert timeline_res.status_code == 200
    timeline = timeline_res.json()
    assert len(timeline) == 1
    assert timeline[0]["status"] == "SUBMITTED"
    assert timeline[0]["notes"] == "Complaint submitted successfully."

    # 5. Query timeline by Citizen B (Union 2) -> in single union system, check_union_isolation is a no-op, so accessing other IDs is allowed
    timeline_b_res = client.get(f"/api/v1/complaints/{complaint_id}/timeline", headers=headers_citizen_b)
    assert timeline_b_res.status_code == 200

    # 6. Admin 2 (Union 2) attempts to view Complaint A's timeline -> should succeed in single-union mode
    view_admin2_res = client.get(
        f"/api/v1/complaints/{complaint_id}/timeline",
        headers=headers_admin2
    )
    assert view_admin2_res.status_code == 200

    # 7. Citizen A attempts to update status of Complaint A -> should fail (RBAC Restricted to Admin/Mod)
    status_citizen_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "UNDER_REVIEW", "notes": "Trying to update."},
        headers=headers_citizen_a
    )
    assert status_citizen_res.status_code == 403

    # 8. Attempt invalid status transition (SUBMITTED -> RESOLVED directly) -> should fail (400 validation error)
    invalid_transition_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "RESOLVED", "notes": "Skip reviews."},
        headers=headers_admin1
    )
    assert invalid_transition_res.status_code == 400

    # 9. Admin 1 (Union 1) updates status of Complaint A -> should succeed
    status_admin1_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        json={"status": "UNDER_REVIEW", "notes": "Inspection team dispatched to Ward 3."},
        headers=headers_admin1
    )
    assert status_admin1_res.status_code == 200
    assert status_admin1_res.json()["status"] == "UNDER_REVIEW"

    # 10. Query timeline by Citizen A -> should now contain 2 entries
    timeline_res = client.get(f"/api/v1/complaints/{complaint_id}/timeline", headers=headers_citizen_a)
    assert timeline_res.status_code == 200
    timeline = timeline_res.json()
    assert len(timeline) == 2
    assert timeline[0]["status"] == "SUBMITTED"
    assert timeline[1]["status"] == "UNDER_REVIEW"
    assert timeline[1]["notes"] == "Inspection team dispatched to Ward 3."

    # 11. Check if notification was dispatched to Citizen A
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        notif = db.query(UserNotification).filter(UserNotification.user_id == citizen_a_id).first()
        assert notif is not None
        assert "UNDER_REVIEW" in notif.message_en
        assert "পর্যালোচনারধীন" in notif.message_bn
    finally:
        db_gen.close()


def test_admin_complaint_queue_and_filters(setup_database):
    # 1. Register users
    headers_citizen = register_and_login_user("01822222221")
    headers_admin1 = register_and_login_user("01822222222")
    client.post("/api/v1/test-complaints-promote/01822222222/UnionAdmin")

    union_res = client.post("/api/v1/test-complaints-create-union?name_en=ThirdUnion")
    union3_id = union_res.json()["id"]
    headers_admin3 = register_and_login_user("01822222223")
    client.post("/api/v1/test-complaints-promote/01822222223/UnionAdmin")

    # 2. Citizen tries to access admin queue -> should fail with 403
    queue_citizen_res = client.get("/api/v1/complaints", headers=headers_citizen)
    assert queue_citizen_res.status_code == 403

    # 3. Create three complaints in Union 1 with different priority/status/ward/title:
    client.post(
        "/api/v1/complaints",
        json={"title": "Water logging near road", "description": "Too much water.", "category": "Utilities", "ward_number": 2, "priority": "High"},
        headers=headers_citizen
    )
    client.post(
        "/api/v1/complaints",
        json={"title": "Garbage dump pile", "description": "Smells bad.", "category": "Sanitation", "ward_number": 3, "priority": "Medium"},
        headers=headers_citizen
    )
    res_bridge = client.post(
        "/api/v1/complaints",
        json={"title": "Bridge damage", "description": "Structural collapse risk.", "category": "Infrastructure", "ward_number": 3, "priority": "Critical"},
        headers=headers_citizen
    )
    bridge_complaint_id = res_bridge.json()["id"]

    # Let's transition Complaint 3 (Bridge damage) to "UNDER_REVIEW"
    client.post(
        f"/api/v1/complaints/{bridge_complaint_id}/status",
        json={"status": "UNDER_REVIEW", "notes": "Dispatched bridge inspector."},
        headers=headers_admin1
    )

    # 4. Admin 3 (Union 3) queries queue -> in single union system, check_union_isolation is a no-op, so Admin 3 sees all complaints (total = 3)
    queue_admin3_res = client.get("/api/v1/complaints", headers=headers_admin3)
    assert queue_admin3_res.status_code == 200
    assert queue_admin3_res.json()["total"] == 3

    # 5. Admin 1 (Union 1) queries queue with no filters -> should return all 3 complaints
    queue_res = client.get("/api/v1/complaints", headers=headers_admin1)
    assert queue_res.status_code == 200
    data = queue_res.json()
    assert data["total"] == 3
    assert len(data["items"]) == 3

    # 6. Filter by Priority ("Critical") -> should return 1 item (Bridge damage)
    queue_priority_res = client.get("/api/v1/complaints?priority=Critical", headers=headers_admin1)
    assert queue_priority_res.json()["total"] == 1
    assert queue_priority_res.json()["items"][0]["title"] == "Bridge damage"

    # 7. Filter by Status ("UNDER_REVIEW") -> should return 1 item (Bridge damage)
    queue_status_res = client.get("/api/v1/complaints?status=UNDER_REVIEW", headers=headers_admin1)
    assert queue_status_res.json()["total"] == 1
    assert queue_status_res.json()["items"][0]["title"] == "Bridge damage"

    # 8. Filter by Ward (ward_number=3) -> should return 2 items (Garbage dump, Bridge damage)
    queue_ward_res = client.get("/api/v1/complaints?ward_number=3", headers=headers_admin1)
    assert queue_ward_res.json()["total"] == 2

    # 9. Search (search="logging") -> should return 1 item (Water logging near road)
    queue_search_res = client.get("/api/v1/complaints?search=logging", headers=headers_admin1)
    assert queue_search_res.json()["total"] == 1
    assert queue_search_res.json()["items"][0]["title"] == "Water logging near road"


def test_officer_assignment_to_complaint(setup_database):
    # 1. Register users
    headers_citizen = register_and_login_user("01833333331")
    headers_admin1 = register_and_login_user("01833333332")
    client.post("/api/v1/test-complaints-promote/01833333332/UnionAdmin")

    headers_officer = register_and_login_user("01833333333")
    client.post("/api/v1/test-complaints-promote/01833333333/ServiceOfficer")

    # Create a second Union and register an officer there
    union_res = client.post("/api/v1/test-complaints-create-union?name_en=FourthUnion")
    union4_id = union_res.json()["id"]
    headers_officer_union4 = register_and_login_user("01833333334")
    client.post("/api/v1/test-complaints-promote/01833333334/ServiceOfficer")

    # Resolve UUIDs for verification
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        citizen_id = db.query(User).filter(User.phone == "01833333331").first().id
        officer_id = db.query(User).filter(User.phone == "01833333333").first().id
        officer_union4_id = db.query(User).filter(User.phone == "01833333334").first().id
    finally:
        db_gen.close()

    # 2. Citizen submits a complaint (status = SUBMITTED)
    complaint_res = client.post(
        "/api/v1/complaints",
        json={"title": "Broken pipe", "description": "Water pipe leak.", "category": "Utilities", "ward_number": 3, "priority": "Medium"},
        headers=headers_citizen
    )
    assert complaint_res.status_code == 201
    complaint_id = complaint_res.json()["id"]

    # 3. Citizen attempts to assign officer -> should fail with 403
    assign_citizen_res = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        json={"officer_id": str(officer_id)},
        headers=headers_citizen
    )
    assert assign_citizen_res.status_code == 403

    # 4. Admin 1 attempts to assign an officer from Union 4 (another Union) -> should succeed in single union mode
    assign_union4_res = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        json={"officer_id": str(officer_union4_id)},
        headers=headers_admin1
    )
    assert assign_union4_res.status_code == 200

    # 5. Admin 1 attempts to assign a citizen user as officer -> should fail with 403
    assign_citizen_as_officer_res = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        json={"officer_id": str(citizen_id)},
        headers=headers_admin1
    )
    assert assign_citizen_as_officer_res.status_code == 403

    # 6. Admin 1 assigns local Service Officer -> should succeed
    assign_success_res = client.post(
        f"/api/v1/complaints/{complaint_id}/assign",
        json={"officer_id": str(officer_id)},
        headers=headers_admin1
    )
    assert assign_success_res.status_code == 200
    data = assign_success_res.json()
    assert data["assigned_officer_id"] == str(officer_id)
    # Complaint status should auto-transition to ASSIGNED when assigned
    assert data["status"] == "ASSIGNED"

    # 7. Check timeline entries -> should contain 3 entries (Initial submission, first assignment, second assignment)
    timeline_res = client.get(f"/api/v1/complaints/{complaint_id}/timeline", headers=headers_citizen)
    assert timeline_res.status_code == 200
    timeline = timeline_res.json()
    assert len(timeline) == 3
    assert timeline[0]["status"] == "SUBMITTED"
    assert timeline[1]["status"] == "ASSIGNED"
    assert "Status auto-transitioned" in timeline[1]["notes"]
    assert timeline[2]["status"] == "ASSIGNED"
    assert "Assigned to" in timeline[2]["notes"]

    # 8. Verify notifications are dispatched to both Officer and Citizen
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        # Officer notification
        officer_notif = db.query(UserNotification).filter(UserNotification.user_id == officer_id).first()
        assert officer_notif is not None
        assert "assigned" in officer_notif.message_en
        assert "নিয়োজিত" in officer_notif.message_bn

        # Citizen notification
        citizen_notif = db.query(UserNotification).filter(UserNotification.user_id == citizen_id).first()
        assert citizen_notif is not None
        assert "assigned to your complaint" in citizen_notif.message_en
        assert "নিয়োজিত হয়েছেন" in citizen_notif.message_bn
    finally:
        db_gen.close()




