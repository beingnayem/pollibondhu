import pytest
import uuid
from fastapi.testclient import TestClient
from fastapi import Depends
from app.main import app
from app.api.deps import get_db
from app.models.survey import Survey, SurveyResponse

client = TestClient(app)


def register_and_login_helper(phone: str, role: str = "Citizen"):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "ব্যবহারকারী",
        "nid": f"70000{phone[-5:]}",
        "date_of_birth": "1995-08-20",
        "ward_number": 2,
        "village": "Union Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    
    # Promote if not Citizen
    if role != "Citizen":
        client.post(f"/api/v1/test-surveys-promote/{phone}/{role}")
        
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


# Promote route helper for testing
@app.post("/api/v1/test-surveys-promote/{phone}/{role}")
def mock_surveys_promote(phone: str, role: str, db = Depends(get_db)):
    from app.models.user import User
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}


def test_survey_crud_voting_and_analytics(setup_database):
    # 1. Register users
    citizen_headers = register_and_login_helper("01611111111", "Citizen")
    admin_headers = register_and_login_helper("01622222222", "UnionAdmin")

    # 2. Citizen tries to create a survey -> Should fail (403)
    survey_payload = {
        "title_en": "Waste Management Survey",
        "title_bn": "বর্জ্য ব্যবস্থাপনা জরিপ",
        "description_en": "Opinions on new garbage collection schedules.",
        "description_bn": "নতুন আবর্জনা সংগ্রহের সময়সূচী সম্পর্কে মতামত।",
        "is_active": True,
        "questions": [
            {
                "question_text_en": "Do you support daily collection?",
                "question_text_bn": "আপনি কি প্রতিদিন বর্জ্য সংগ্রহ সমর্থন করেন?",
                "options": [
                    {"option_text_en": "Yes", "option_text_bn": "হ্যাঁ"},
                    {"option_text_en": "No", "option_text_bn": "না"}
                ]
            }
        ]
    }
    citizen_create = client.post("/api/v1/surveys", json=survey_payload, headers=citizen_headers)
    assert citizen_create.status_code == 403

    # 3. Admin creates the survey -> Should succeed
    admin_create = client.post("/api/v1/surveys", json=survey_payload, headers=admin_headers)
    assert admin_create.status_code == 201
    survey_data = admin_create.json()
    assert survey_data["title_en"] == "Waste Management Survey"
    assert "id" in survey_data
    survey_id = survey_data["id"]
    
    # Retrieve question and option IDs
    question_id = survey_data["questions"][0]["id"]
    yes_option_id = survey_data["questions"][0]["options"][0]["id"]
    no_option_id = survey_data["questions"][0]["options"][1]["id"]

    # 4. Public list surveys
    list_surveys_resp = client.get("/api/v1/surveys")
    assert list_surveys_resp.status_code == 200
    assert len(list_surveys_resp.json()) == 1
    assert list_surveys_resp.json()[0]["is_voted_by_me"] is False
    assert list_surveys_resp.json()[0]["response_count"] == 0

    # 5. Citizen submits vote -> Should succeed (204)
    vote_payload = {
        "answers": [
            {
                "question_id": question_id,
                "option_id": yes_option_id
            }
        ]
    }
    vote_resp = client.post(f"/api/v1/surveys/{survey_id}/vote", json=vote_payload, headers=citizen_headers)
    assert vote_resp.status_code == 204

    # 6. Citizen tries to vote again -> Should fail (400 - duplicate voting constraint)
    double_vote = client.post(f"/api/v1/surveys/{survey_id}/vote", json=vote_payload, headers=citizen_headers)
    assert double_vote.status_code == 400
    assert double_vote.json()["code"] == "DUPLICATE_VOTE"

    # 7. Another citizen votes "No"
    citizen_headers_2 = register_and_login_helper("01633333333", "Citizen")
    vote_no_payload = {
        "answers": [
            {
                "question_id": question_id,
                "option_id": no_option_id
            }
        ]
    }
    vote_resp_2 = client.post(f"/api/v1/surveys/{survey_id}/vote", json=vote_no_payload, headers=citizen_headers_2)
    assert vote_resp_2.status_code == 204

    # 8. Check admin analytics calculations -> Should return 50% "Yes" and 50% "No"
    analytics_resp = client.get(f"/api/v1/surveys/{survey_id}/analytics", headers=admin_headers)
    assert analytics_resp.status_code == 200
    analytics_data = analytics_resp.json()
    assert analytics_data["total_submissions"] == 2
    
    question_stats = analytics_data["questions"][0]
    assert question_stats["total_responses"] == 2
    
    yes_stats = next(opt for opt in question_stats["options"] if opt["option_id"] == yes_option_id)
    no_stats = next(opt for opt in question_stats["options"] if opt["option_id"] == no_option_id)
    
    assert yes_stats["votes_count"] == 1
    assert yes_stats["percentage"] == 50.0
    assert no_stats["votes_count"] == 1
    assert no_stats["percentage"] == 50.0
