"""Tests for the federated global search endpoint."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_search_requires_query():
    """Missing q param → 422."""
    resp = client.get("/api/v1/search")
    assert resp.status_code == 422


def test_search_min_length():
    """Single character query → 422 (min_length=2)."""
    resp = client.get("/api/v1/search?q=a")
    assert resp.status_code == 422


def test_search_valid_returns_response_shape():
    """Valid query returns a well-formed SearchResponse."""
    resp = client.get("/api/v1/search?q=test")
    assert resp.status_code == 200
    data = resp.json()
    assert "query" in data
    assert "total" in data
    assert "page" in data
    assert "pages" in data
    assert "limit" in data
    assert "results" in data
    assert isinstance(data["results"], list)
    assert data["query"] == "test"


def test_search_pagination_fields():
    """Pagination metadata is always present and consistent."""
    resp = client.get("/api/v1/search?q=health&page=1&limit=5")
    assert resp.status_code == 200
    data = resp.json()
    assert data["page"] == 1
    assert data["limit"] == 5
    assert len(data["results"]) <= 5


def test_search_category_filter_valid():
    """Filtering by a single valid category works."""
    resp = client.get("/api/v1/search?q=health&categories=ngo")
    assert resp.status_code == 200
    data = resp.json()
    # All returned results must belong to the filtered category
    for result in data["results"]:
        assert result["category"] == "ngo"


def test_search_category_filter_invalid():
    """Invalid category in filter returns 422."""
    resp = client.get("/api/v1/search?q=test&categories=invalid_category")
    assert resp.status_code == 422


def test_search_multiple_categories():
    """Multiple categories can be combined with a comma."""
    resp = client.get("/api/v1/search?q=test&categories=service,event")
    assert resp.status_code == 200
    data = resp.json()
    assert set(data["categories_searched"]) == {"service", "event"}
    for result in data["results"]:
        assert result["category"] in {"service", "event"}


def test_search_result_fields():
    """Each result has all required fields."""
    resp = client.get("/api/v1/search?q=the")
    assert resp.status_code == 200
    for result in resp.json()["results"]:
        assert "id" in result
        assert "category" in result
        assert "title_en" in result
        assert "title_bn" in result
        assert "excerpt_en" in result
        assert "url_path" in result
        assert not result["url_path"].startswith("/portal")
