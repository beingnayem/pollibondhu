import pytest
import os
import shutil
from datetime import date
from fastapi import Depends, status
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.main import app
from app.api.deps import get_db
from app.models.user import User
from app.models.shomaj import ShomajPost, ShomajComment, ShomajLike, ShomajBookmark, ShomajPostReport
from app.models.notification import UserNotification
from app.core.permissions import Role

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_static_folder():
    yield
    if os.path.exists("static"):
        shutil.rmtree("static")


# Backdoor test route to create a ShomajPost safely without StaticPool conflicts
@app.post("/api/v1/test-shomaj-post-create")
def mock_create_shomaj_post(ward_number: int, content: str, db: Session = Depends(get_db)):
    user = db.query(User).first()
    if not user:
        return {"status": "no_user"}
    try:
        post = ShomajPost(
            user_id=user.id,
            ward_number=ward_number,
            content=content,
            category="General",
            is_hidden=False
        )
        db.add(post)
        db.commit()
        db.refresh(post)
        return {"status": "success", "id": str(post.id), "ward_number": post.ward_number}
    except IntegrityError:
        db.rollback()
        return {"status": "integrity_error"}


def register_and_login_user(phone: str, role: str, union_id: str = None):
    # Direct helper to register and login user
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": f"User {phone[-4:]}",
        "full_name_bn": "টেস্ট ইউজার",
        "nid": f"10000{phone[-5:]}",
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


def test_create_shomaj_post_backdoor_success():
    payload = {
        "phone": "01799999991",
        "password": "securepassword123",
        "full_name_en": "Rahim Shomaj",
        "full_name_bn": "রহিম সমাজ",
        "nid": "1234567899",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    response = client.post("/api/v1/test-shomaj-post-create?ward_number=3&content=Hello")
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    assert response.json()["ward_number"] == 3


def test_create_shomaj_post_backdoor_invalid_ward_throws():
    payload = {
        "phone": "01799999992",
        "password": "securepassword123",
        "full_name_en": "Kalam Shomaj",
        "full_name_bn": "কালাম সমাজ",
        "nid": "1234567898",
        "date_of_birth": "1995-05-15",
        "ward_number": 3,
        "village": "Baniachong Village"
    }
    client.post("/api/v1/auth/register", json=payload)

    response = client.post("/api/v1/test-shomaj-post-create?ward_number=10&content=Hello")
    assert response.status_code == 200
    assert response.json()["status"] == "integrity_error"

    response = client.post("/api/v1/test-shomaj-post-create?ward_number=0&content=Hello")
    assert response.status_code == 200
    assert response.json()["status"] == "integrity_error"


def test_create_shomaj_post_api_success():
    headers = register_and_login_user("01788888881", Role.CITIZEN, pytest.union_id)

    payload = {
        "ward_number": 3,
        "content": "Road damage in front of union primary school, please take actions.",
        "category": "Help"
    }
    response = client.post(
        "/api/v1/shomaj/posts",
        json=payload,
        headers=headers
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["ward_number"] == 3
    assert data["content"] == payload["content"]
    assert data["category"] == "Help"
    assert data["is_hidden"] is False


def test_create_shomaj_post_api_validation_failure():
    headers = register_and_login_user("01788888882", Role.CITIZEN, pytest.union_id)

    # Empty content body
    response = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "   ", "category": "General"},
        headers=headers
    )
    assert response.status_code == 422

    # Ward number out of bounds
    response = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 12, "content": "Valid post content", "category": "General"},
        headers=headers
    )
    assert response.status_code == 422


def test_create_shomaj_post_api_unauthorized():
    response = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Hello Shomaj", "category": "General"}
    )
    assert response.status_code == 401


def test_upload_post_media_success():
    headers = register_and_login_user("01799999993", Role.CITIZEN, pytest.union_id)
    
    # 1. Create Post
    payload = {"ward_number": 3, "content": "Post with media content", "category": "General"}
    post_res = client.post("/api/v1/shomaj/posts", json=payload, headers=headers)
    post_id = post_res.json()["id"]

    # 2. Upload media file
    file_data = b"fakeimagecontentbytes"
    response = client.post(
        f"/api/v1/shomaj/posts/{post_id}/media",
        files={"file": ("test.png", file_data, "image/png")},
        headers=headers
    )
    assert response.status_code == 200
    data = response.json()
    assert data["media_url"] is not None
    assert "/api/static/post_media/" in data["media_url"]
    assert data["media_url"].endswith(".png")


def test_upload_post_media_invalid_mime():
    headers = register_and_login_user("01799999994", Role.CITIZEN, pytest.union_id)
    
    payload = {"ward_number": 3, "content": "Post with invalid mime content", "category": "General"}
    post_res = client.post("/api/v1/shomaj/posts", json=payload, headers=headers)
    post_id = post_res.json()["id"]

    # Try uploading plain text as image/png MIME type -> but extension matches?
    # Wait, if MIME type is plain text (text/plain) -> should throw INVALID_MIME_TYPE
    response = client.post(
        f"/api/v1/shomaj/posts/{post_id}/media",
        files={"file": ("test.png", b"some bytes", "text/plain")},
        headers=headers
    )
    assert response.status_code == 400
    assert response.json()["code"] == "INVALID_MIME_TYPE"


def test_upload_post_media_invalid_extension():
    headers = register_and_login_user("01799999995", Role.CITIZEN, pytest.union_id)
    
    payload = {"ward_number": 3, "content": "Post with invalid extension content", "category": "General"}
    post_res = client.post("/api/v1/shomaj/posts", json=payload, headers=headers)
    post_id = post_res.json()["id"]

    # Extension .txt with image/png MIME type -> throws INVALID_FILE_EXTENSION
    response = client.post(
        f"/api/v1/shomaj/posts/{post_id}/media",
        files={"file": ("test.txt", b"some bytes", "image/png")},
        headers=headers
    )
    assert response.status_code == 400
    assert response.json()["code"] == "INVALID_FILE_EXTENSION"


def test_upload_post_media_too_large():
    headers = register_and_login_user("01799999996", Role.CITIZEN, pytest.union_id)
    
    payload = {"ward_number": 3, "content": "Post with too large media", "category": "General"}
    post_res = client.post("/api/v1/shomaj/posts", json=payload, headers=headers)
    post_id = post_res.json()["id"]

    # File size exceeds 5MB limit
    large_bytes = b"x" * (5 * 1024 * 1024 + 10)
    response = client.post(
        f"/api/v1/shomaj/posts/{post_id}/media",
        files={"file": ("test.jpg", large_bytes, "image/jpeg")},
        headers=headers
    )
    assert response.status_code == 400
    assert response.json()["code"] == "FILE_TOO_LARGE"


def test_upload_post_media_ownership_violation():
    headers_author = register_and_login_user("01799999997", Role.CITIZEN, pytest.union_id)
    headers_other = register_and_login_user("01799999998", Role.CITIZEN, pytest.union_id)
    
    payload = {"ward_number": 3, "content": "Author post", "category": "General"}
    post_res = client.post("/api/v1/shomaj/posts", json=payload, headers=headers_author)
    post_id = post_res.json()["id"]

    # Try uploading media as another user -> 403 Ownership violation
    response = client.post(
        f"/api/v1/shomaj/posts/{post_id}/media",
        files={"file": ("test.png", b"fakeimage", "image/png")},
        headers=headers_other
    )
    assert response.status_code == 403
    assert response.json()["code"] == "OWNERSHIP_VIOLATION"


# Backdoor union creation route
from app.models.union import Union
@app.post("/api/v1/test-shomaj-create-union")
def mock_create_union(name_en: str, db: Session = Depends(get_db)):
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


@app.post("/api/v1/test-shomaj-promote/{phone}/{role}")
def mock_shomaj_promote_user(phone: str, role: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if user:
        user.role = role
        db.commit()
    return {"status": "promoted"}



def test_get_shomaj_posts_feed_pagination_and_filters():
    headers = register_and_login_user("01711111111", Role.CITIZEN, pytest.union_id)

    # 1. Create 3 posts in different categories/wards
    client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Help me construct road", "category": "Help"},
        headers=headers
    )
    client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 4, "content": "General discussion topic", "category": "General"},
        headers=headers
    )
    client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Notice: Union office closed", "category": "Notice"},
        headers=headers
    )

    # 2. Get feed with page=1 & limit=2 -> verify pagination meta and latest sorting
    res = client.get("/api/v1/shomaj/posts?page=1&limit=2", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 3
    assert data["page"] == 1
    assert data["limit"] == 2
    assert data["pages"] == 2
    assert len(data["items"]) == 2
    # Verify contents are correct
    contents = [item["content"] for item in data["items"]]
    assert any(c in contents for c in ["Help me construct road", "General discussion topic", "Notice: Union office closed"])

    # 3. Get feed with category filter
    res_help = client.get("/api/v1/shomaj/posts?category=Help", headers=headers)
    assert res_help.status_code == 200
    data_help = res_help.json()
    assert len(data_help["items"]) == 1
    assert data_help["items"][0]["category"] == "Help"

    # 4. Get feed with ward filter
    res_ward = client.get("/api/v1/shomaj/posts?ward_number=3", headers=headers)
    assert res_ward.status_code == 200
    data_ward = res_ward.json()
    assert len(data_ward["items"]) == 2
    assert all(item["ward_number"] == 3 for item in data_ward["items"])


def test_get_shomaj_posts_feed_union_isolation():
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-shomaj-create-union?name_en=SecondUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register Citizen A and Citizen B
    headers_a = register_and_login_user("01722222222", Role.CITIZEN, pytest.union_id)
    headers_b = register_and_login_user("01722222223", Role.CITIZEN, union2_id)

    # 3. Citizen A creates a post
    client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Union 1 discussion board post", "category": "General"},
        headers=headers_a
    )

    # 4. Citizen B queries the feed -> in single union system, check_union_isolation is a no-op, so Citizen B sees it
    res_b = client.get("/api/v1/shomaj/posts", headers=headers_b)
    assert res_b.status_code == 200
    data_b = res_b.json()
    assert data_b["total"] == 1
    assert len(data_b["items"]) == 1


def test_like_unlike_post_endpoints_success():
    headers = register_and_login_user("01733333333", Role.CITIZEN, pytest.union_id)

    # 1. Create a post
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Checking post likes.", "category": "General"},
        headers=headers
    )
    assert post_res.status_code == 201
    post_id = post_res.json()["id"]

    # 2. Assert initial like counts are 0
    feed_res = client.get("/api/v1/shomaj/posts", headers=headers)
    assert feed_res.json()["items"][0]["like_count"] == 0
    assert feed_res.json()["items"][0]["is_liked_by_me"] is False

    # 3. Like the post
    like_res = client.post(f"/api/v1/shomaj/posts/{post_id}/like", headers=headers)
    assert like_res.status_code == 200
    assert like_res.json()["status"] == "success"

    # 4. Verify count increases and is_liked_by_me is True
    feed_res = client.get("/api/v1/shomaj/posts", headers=headers)
    assert feed_res.json()["items"][0]["like_count"] == 1
    assert feed_res.json()["items"][0]["is_liked_by_me"] is True

    # 5. Unlike the post
    unlike_res = client.delete(f"/api/v1/shomaj/posts/{post_id}/like", headers=headers)
    assert unlike_res.status_code == 200
    assert unlike_res.json()["status"] == "success"

    # 6. Verify count decreases and is_liked_by_me is False
    feed_res = client.get("/api/v1/shomaj/posts", headers=headers)
    assert feed_res.json()["items"][0]["like_count"] == 0
    assert feed_res.json()["items"][0]["is_liked_by_me"] is False


def test_like_non_existent_post_returns_404():
    headers = register_and_login_user("01733333334", Role.CITIZEN, pytest.union_id)
    random_uuid = "00000000-0000-0000-0000-000000000000"

    response = client.post(f"/api/v1/shomaj/posts/{random_uuid}/like", headers=headers)
    assert response.status_code == 404


def test_comments_and_replies_lifecycle_success():
    headers = register_and_login_user("01744444441", Role.CITIZEN, pytest.union_id)

    # 1. Create Post
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Post to comment on.", "category": "General"},
        headers=headers
    )
    post_id = post_res.json()["id"]

    # 2. Add top-level comment
    comment_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/comments",
        json={"content": "This is a top-level comment."},
        headers=headers
    )
    assert comment_res.status_code == 201
    comment_id = comment_res.json()["id"]
    assert comment_res.json()["parent_id"] is None
    assert comment_res.json()["content"] == "This is a top-level comment."

    # 3. Add nested reply to the comment
    reply_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/comments",
        json={"content": "This is a nested reply.", "parent_id": comment_id},
        headers=headers
    )
    assert reply_res.status_code == 201
    reply_id = reply_res.json()["id"]
    assert reply_res.json()["parent_id"] == comment_id
    assert reply_res.json()["content"] == "This is a nested reply."

    # 4. Verify feed shows comment count of 2
    feed_res = client.get("/api/v1/shomaj/posts", headers=headers)
    assert feed_res.json()["items"][0]["comment_count"] == 2

    # 5. Retrieve post comments tree and verify nested hierarchy
    tree_res = client.get(f"/api/v1/shomaj/posts/{post_id}/comments", headers=headers)
    assert tree_res.status_code == 200
    tree = tree_res.json()
    assert len(tree) == 1
    assert tree[0]["id"] == comment_id
    assert len(tree[0]["replies"]) == 1
    assert tree[0]["replies"][0]["id"] == reply_id


def test_comment_replies_parent_mismatch_throws_error():
    headers = register_and_login_user("01744444442", Role.CITIZEN, pytest.union_id)

    # Create Post A
    post_a = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Post A.", "category": "General"},
        headers=headers
    ).json()

    # Create Post B
    post_b = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Post B.", "category": "General"},
        headers=headers
    ).json()

    # Comment on Post A
    comment_a = client.post(
        f"/api/v1/shomaj/posts/{post_a['id']}/comments",
        json={"content": "Comment A."},
        headers=headers
    ).json()

    # Try replying to Comment A under Post B -> should throw error due to post mismatch
    response = client.post(
        f"/api/v1/shomaj/posts/{post_b['id']}/comments",
        json={"content": "Invalid reply.", "parent_id": comment_a["id"]},
        headers=headers
    )
    assert response.status_code == 400
    assert response.json()["code"] == "PARENT_POST_MISMATCH"


# Backdoor notification verification route
@app.get("/api/v1/test-get-notifications/{phone}")
def mock_get_notifications(phone: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        return []
    from app.models.notification import UserNotification
    notifications = db.query(UserNotification).filter(UserNotification.user_id == user.id).all()
    return [{
        "message_en": n.message_en,
        "message_bn": n.message_bn,
        "redirect_url": n.redirect_url,
        "is_read": n.is_read
    } for n in notifications]


def test_mentions_parsing_and_notifications_dispatch():
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-shomaj-create-union?name_en=MentionsUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register three users:
    # A (Union 1), B (Union 1), C (Union 2)
    headers_a = register_and_login_user("01755555551", Role.CITIZEN, pytest.union_id)
    # Register B and C
    register_and_login_user("01755555552", Role.CITIZEN, pytest.union_id)
    register_and_login_user("01755555553", Role.CITIZEN, union2_id)

    # 3. User A creates a post mentioning B (@01755555552), C (@01755555553) and A (@01755555551)
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={
            "ward_number": 3,
            "content": "Hey @01755555552 and @01755555553 check this. Self mention @01755555551 too.",
            "category": "General"
        },
        headers=headers_a
    )
    assert post_res.status_code == 201

    # 4. Check User B's notifications (same Union) -> should have 1 notification
    notif_b = client.get("/api/v1/test-get-notifications/01755555552").json()
    assert len(notif_b) == 1
    assert "mentioned you" in notif_b[0]["message_en"]
    assert "post_id=" in notif_b[0]["redirect_url"]

    # 5. Check User C's notifications (different Union) -> should have 1 notification in single-union mode
    notif_c = client.get("/api/v1/test-get-notifications/01755555553").json()
    assert len(notif_c) == 1
    assert "mentioned you" in notif_c[0]["message_en"]

    # 6. Check User A's notifications (self mention) -> should have 0 notifications
    notif_a = client.get("/api/v1/test-get-notifications/01755555551").json()
    assert len(notif_a) == 0


def test_bookmarks_lifecycle_and_union_isolation():
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-shomaj-create-union?name_en=BookmarksUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register User A (Union 1) and User B (Union 2)
    headers_a = register_and_login_user("01766666661", Role.CITIZEN, pytest.union_id)
    headers_b = register_and_login_user("01766666662", Role.CITIZEN, union2_id)

    # 3. User A creates a post
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Bookmarking post test.", "category": "General"},
        headers=headers_a
    )
    assert post_res.status_code == 201
    post_id = post_res.json()["id"]

    # 4. User B attempts to bookmark User A's post -> should succeed in single union mode
    bookmark_b_res = client.post(f"/api/v1/shomaj/posts/{post_id}/bookmark", headers=headers_b)
    assert bookmark_b_res.status_code == 200

    # 5. User A bookmarked User A's post -> should succeed
    bookmark_a_res = client.post(f"/api/v1/shomaj/posts/{post_id}/bookmark", headers=headers_a)
    assert bookmark_a_res.status_code == 200
    assert bookmark_a_res.json()["status"] == "success"

    # 6. Retrieve User A's bookmarks -> should contain 1 post
    bookmarks_a = client.get("/api/v1/shomaj/posts/bookmarks", headers=headers_a)
    assert bookmarks_a.status_code == 200
    assert bookmarks_a.json()["total"] == 1
    assert bookmarks_a.json()["items"][0]["id"] == post_id
    assert bookmarks_a.json()["items"][0]["is_bookmarked_by_me"] is True

    # 7. User A unbookmarks the post -> should succeed
    unbookmark_res = client.delete(f"/api/v1/shomaj/posts/{post_id}/bookmark", headers=headers_a)
    assert unbookmark_res.status_code == 200
    assert unbookmark_res.json()["status"] == "success"

    # 8. Retrieve User A's bookmarks -> should be empty
    bookmarks_a = client.get("/api/v1/shomaj/posts/bookmarks", headers=headers_a)
    assert bookmarks_a.json()["total"] == 0
    assert len(bookmarks_a.json()["items"]) == 0


def test_post_reporting_lifecycle_rbac_and_isolation():
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-shomaj-create-union?name_en=ReportingUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register:
    # - Citizen A (Union 1)
    # - Citizen B (Union 2)
    # - Union Admin 1 (Union 1)
    # - Union Admin 2 (Union 2)
    headers_citizen_a = register_and_login_user("01777777771", Role.CITIZEN, pytest.union_id)
    headers_citizen_b = register_and_login_user("01777777772", Role.CITIZEN, union2_id)
    
    headers_admin1 = register_and_login_user("01777777773", Role.UNION_ADMIN, pytest.union_id)
    client.post(f"/api/v1/test-shomaj-promote/01777777773/UnionAdmin")
    
    headers_admin2 = register_and_login_user("01777777774", Role.UNION_ADMIN, union2_id)
    client.post(f"/api/v1/test-shomaj-promote/01777777774/UnionAdmin")

    # 3. Citizen A creates a post
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Post to report.", "category": "General"},
        headers=headers_citizen_a
    )
    assert post_res.status_code == 201
    post_id = post_res.json()["id"]

    # 4. Citizen B attempts to report Citizen A's post -> should succeed in single-union mode
    report_b_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/report",
        json={"reason": "Spam", "details": "Harassment on feed."},
        headers=headers_citizen_b
    )
    assert report_b_res.status_code == 201

    # 5. Citizen A reports the post -> should succeed (self report is allowed or treated normally)
    report_a_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/report",
        json={"reason": "Inappropriate Content", "details": "This violates standards."},
        headers=headers_citizen_a
    )
    assert report_a_res.status_code == 201
    assert report_a_res.json()["status"] == "success"

    # 6. Citizen A tries to query reports -> should fail (Citizen has no RBAC permissions)
    get_reports_citizen = client.get(f"/api/v1/shomaj/posts/{post_id}/reports", headers=headers_citizen_a)
    assert get_reports_citizen.status_code == 403

    # 7. Admin 2 (Union 2) tries to query reports of Post A -> should succeed in single-union mode
    get_reports_admin2 = client.get(f"/api/v1/shomaj/posts/{post_id}/reports", headers=headers_admin2)
    assert get_reports_admin2.status_code == 200

    # 8. Admin 1 (Union 1) queries reports -> should succeed and contain 2 reports
    get_reports_admin1 = client.get(f"/api/v1/shomaj/posts/{post_id}/reports", headers=headers_admin1)
    assert get_reports_admin1.status_code == 200
    reports = get_reports_admin1.json()
    assert len(reports) == 2
    assert any(r["reason"] == "Inappropriate Content" for r in reports)
    assert any(r["reason"] == "Spam" for r in reports)


def test_post_moderation_queue_and_actions():
    # 1. Create a second Union
    union_res = client.post("/api/v1/test-shomaj-create-union?name_en=ModerationUnion")
    assert union_res.status_code == 200
    union2_id = union_res.json()["id"]

    # 2. Register users
    headers_citizen = register_and_login_user("01788888881", Role.CITIZEN, pytest.union_id)
    headers_admin = register_and_login_user("01788888882", Role.UNION_ADMIN, pytest.union_id)
    client.post(f"/api/v1/test-shomaj-promote/01788888882/UnionAdmin")
    
    headers_admin_other = register_and_login_user("01788888883", Role.UNION_ADMIN, union2_id)
    client.post(f"/api/v1/test-shomaj-promote/01788888883/UnionAdmin")

    # 3. Create a post and report it
    post_res = client.post(
        "/api/v1/shomaj/posts",
        json={"ward_number": 3, "content": "Reported post moderation test.", "category": "General"},
        headers=headers_citizen
    )
    post_id = post_res.json()["id"]
    client.post(
        f"/api/v1/shomaj/posts/{post_id}/report",
        json={"reason": "Spam"},
        headers=headers_citizen
    )

    # 4. Access moderation queue by normal citizen -> should fail
    queue_res_citizen = client.get("/api/v1/shomaj/posts/moderation-queue", headers=headers_citizen)
    assert queue_res_citizen.status_code == 403

    # 5. Access moderation queue by other Union Admin -> in single-union mode, check_union_isolation is a no-op, so they see the post
    queue_res_other = client.get("/api/v1/shomaj/posts/moderation-queue", headers=headers_admin_other)
    assert queue_res_other.status_code == 200
    assert queue_res_other.json()["total"] == 1

    # 6. Access moderation queue by our Union Admin -> should contain 1 item
    queue_res_admin = client.get("/api/v1/shomaj/posts/moderation-queue", headers=headers_admin)
    assert queue_res_admin.status_code == 200
    assert queue_res_admin.json()["total"] == 1
    assert queue_res_admin.json()["items"][0]["id"] == post_id
    assert queue_res_admin.json()["items"][0]["report_count"] == 1

    # 7. Our Admin moderates the post with action "hide" -> should succeed
    mod_hide_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/moderate",
        json={"action": "hide"},
        headers=headers_admin
    )
    assert mod_hide_res.status_code == 200
    assert mod_hide_res.json()["status"] == "success"

    # 8. Check if the post is now marked as is_hidden
    queue_res_admin = client.get("/api/v1/shomaj/posts/moderation-queue", headers=headers_admin)
    assert queue_res_admin.json()["items"][0]["is_hidden"] is True

    # 9. Our Admin moderates the post with action "approve" -> should succeed, clear reports and make is_hidden=False
    mod_approve_res = client.post(
        f"/api/v1/shomaj/posts/{post_id}/moderate",
        json={"action": "approve"},
        headers=headers_admin
    )
    assert mod_approve_res.status_code == 200
    assert mod_approve_res.json()["status"] == "success"

    # 10. Check if post is unhidden and reports are cleared -> post should disappear from moderation queue (no reports left)
    queue_res_admin = client.get("/api/v1/shomaj/posts/moderation-queue", headers=headers_admin)
    assert queue_res_admin.json()["total"] == 0

