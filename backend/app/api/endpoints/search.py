"""
Global Search endpoint — federated ILIKE queries across 6 content tables.

GET /search?q=<query>&categories=service,ngo&page=1&limit=20

The handler fans out lightweight ILIKE queries to each requested category,
collects normalised SearchResult objects, merges them, and returns a single
paginated SearchResponse.  No external search engine is required at this scale.
"""
from __future__ import annotations

import math
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.search import SearchResult, SearchResponse, VALID_CATEGORIES

# Models
from app.models.service import ServiceForm
from app.models.shomaj import ShomajPost
from app.models.announcement import Announcement
from app.models.ngo import Ngo
from app.models.crop import Crop
from app.models.event import Event

router = APIRouter()


# ──────────────────────────────────────────────────────────────────────────────
# Per-category fan-out helpers
# Each returns a list[SearchResult]; all queries are lightweight ILIKE scans.
# ──────────────────────────────────────────────────────────────────────────────

def _search_services(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(ServiceForm)
        .filter(
            ServiceForm.is_active == True,
            (ServiceForm.title_en.ilike(f"%{q}%")) | (ServiceForm.title_bn.ilike(f"%{q}%"))
        )
        .order_by(ServiceForm.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="service",
            title_en=r.title_en,
            title_bn=r.title_bn,
            excerpt_en=f"Government service — Processing time: {r.processing_time or 'N/A'} — Fee: BDT {r.fee_amount}",
            excerpt_bn=f"সরকারি সেবা — প্রক্রিয়ার সময়: {r.processing_time or 'N/A'} — ফি: {r.fee_amount} টাকা",
            url_path="/portal?tab=applications",
            metadata={"fee": str(r.fee_amount), "processing_time": r.processing_time},
        )
        for r in rows
    ]


def _search_posts(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(ShomajPost)
        .filter(
            ShomajPost.is_hidden == False,
            ShomajPost.content.ilike(f"%{q}%")
        )
        .order_by(ShomajPost.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="post",
            title_en=f"Community Post — Ward {r.ward_number}",
            title_bn=f"সামাজিক পোস্ট — ওয়ার্ড {r.ward_number}",
            excerpt_en=r.content[:200],
            excerpt_bn=r.content[:200],
            url_path="/shomaj",
            metadata={"ward_number": r.ward_number, "category": r.category},
        )
        for r in rows
    ]


def _search_announcements(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(Announcement)
        .filter(
            Announcement.status == "Published",
            (Announcement.title_en.ilike(f"%{q}%"))
            | (Announcement.title_bn.ilike(f"%{q}%"))
            | (Announcement.content_en.ilike(f"%{q}%"))
            | (Announcement.content_bn.ilike(f"%{q}%"))
        )
        .order_by(Announcement.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="announcement",
            title_en=r.title_en,
            title_bn=r.title_bn,
            excerpt_en=r.content_en[:200],
            excerpt_bn=r.content_bn[:200],
            url_path="/announcements",
            metadata={},
        )
        for r in rows
    ]


def _search_ngos(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(Ngo)
        .filter(
            Ngo.is_active == True,
            (Ngo.name_en.ilike(f"%{q}%"))
            | (Ngo.name_bn.ilike(f"%{q}%"))
            | (Ngo.description_en.ilike(f"%{q}%"))
            | (Ngo.category.ilike(f"%{q}%"))
        )
        .order_by(Ngo.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="ngo",
            title_en=r.name_en,
            title_bn=r.name_bn,
            excerpt_en=f"{r.category} — {r.description_en[:160]}",
            excerpt_bn=f"{r.category} — {r.description_bn[:160]}",
            url_path="/portal?tab=ngos",
            metadata={"category": r.category, "phone": r.phone},
        )
        for r in rows
    ]


def _search_agriculture(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(Crop)
        .filter(
            (Crop.name_en.ilike(f"%{q}%"))
            | (Crop.name_bn.ilike(f"%{q}%"))
            | (Crop.description_en.ilike(f"%{q}%"))
            | (Crop.season_en.ilike(f"%{q}%"))
            | (Crop.guidelines_en.ilike(f"%{q}%"))
        )
        .order_by(Crop.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="agriculture",
            title_en=r.name_en,
            title_bn=r.name_bn,
            excerpt_en=f"Season: {r.season_en} — {(r.description_en or '')[:160]}",
            excerpt_bn=f"মৌসুম: {r.season_bn} — {(r.description_bn or '')[:160]}",
            url_path="/portal?tab=agriculture",
            metadata={"season_en": r.season_en, "season_bn": r.season_bn},
        )
        for r in rows
    ]


def _search_events(db: Session, q: str) -> List[SearchResult]:
    rows = (
        db.query(Event)
        .filter(
            Event.is_active == True,
            (Event.title_en.ilike(f"%{q}%"))
            | (Event.title_bn.ilike(f"%{q}%"))
            | (Event.description_en.ilike(f"%{q}%"))
            | (Event.location_en.ilike(f"%{q}%"))
        )
        .order_by(Event.event_date.desc())
        .limit(50)
        .all()
    )
    return [
        SearchResult(
            id=str(r.id),
            category="event",
            title_en=r.title_en,
            title_bn=r.title_bn,
            excerpt_en=f"📅 {r.event_date.strftime('%d %b %Y')} — 📍 {r.location_en}",
            excerpt_bn=f"📅 {r.event_date.strftime('%d %b %Y')} — 📍 {r.location_bn}",
            url_path="/portal?tab=events",
            metadata={"event_date": r.event_date.isoformat(), "location_en": r.location_en},
        )
        for r in rows
    ]


# ──────────────────────────────────────────────────────────────────────────────
# Dispatcher map
# ──────────────────────────────────────────────────────────────────────────────

_CATEGORY_PRIORITY = {
    "service": 0,
    "announcement": 1,
    "event": 2,
    "ngo": 3,
    "agriculture": 4,
    "post": 5,
}

_FAN_OUT = {
    "service": _search_services,
    "post": _search_posts,
    "announcement": _search_announcements,
    "ngo": _search_ngos,
    "agriculture": _search_agriculture,
    "event": _search_events,
}


# ──────────────────────────────────────────────────────────────────────────────
# Endpoint
# ──────────────────────────────────────────────────────────────────────────────

@router.get("", response_model=SearchResponse, summary="Federated global search")
def global_search(
    q: str = Query(..., min_length=2, max_length=100, description="Search query (min 2 chars)"),
    categories: Optional[str] = Query(
        None,
        description="Comma-separated list: service,post,announcement,ngo,agriculture,event"
    ),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=5, le=50, description="Results per page"),
    db: Session = Depends(get_db),
):
    """
    Federated search across services, community posts, announcements, NGOs,
    agriculture content, and events.

    - `q`: minimum 2-character search query
    - `categories`: optional comma-separated filter (defaults to all 6)
    - `page` / `limit`: standard pagination controls
    """
    # Determine which categories to search
    if categories:
        requested = {c.strip().lower() for c in categories.split(",")}
        invalid = requested - VALID_CATEGORIES
        if invalid:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid categories: {', '.join(invalid)}. Valid: {', '.join(sorted(VALID_CATEGORIES))}"
            )
        active_categories = sorted(requested, key=lambda c: _CATEGORY_PRIORITY.get(c, 99))
    else:
        active_categories = sorted(VALID_CATEGORIES, key=lambda c: _CATEGORY_PRIORITY.get(c, 99))

    # Fan out queries
    all_results: List[SearchResult] = []
    for cat in active_categories:
        handler = _FAN_OUT[cat]
        try:
            all_results.extend(handler(db, q))
        except Exception:
            # Gracefully skip a failing category — log would go here in production
            pass

    # Stable sort: category priority first, preserve per-category recency order
    all_results.sort(key=lambda r: _CATEGORY_PRIORITY.get(r.category, 99))

    total = len(all_results)
    pages = max(1, math.ceil(total / limit))
    page = min(page, pages)
    offset = (page - 1) * limit
    paginated = all_results[offset : offset + limit]

    return SearchResponse(
        query=q,
        categories_searched=active_categories,
        total=total,
        page=page,
        pages=pages,
        limit=limit,
        results=paginated,
    )
