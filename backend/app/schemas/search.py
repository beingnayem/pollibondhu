from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


VALID_CATEGORIES = {"service", "post", "announcement", "ngo", "agriculture", "event"}


class SearchResult(BaseModel):
    """A single normalised search hit across any content category."""
    id: str
    category: str          # service | post | announcement | ngo | agriculture | event
    title_en: str
    title_bn: str
    excerpt_en: str        # Short descriptive snippet (~160 chars)
    excerpt_bn: str
    url_path: str          # Frontend navigation target
    metadata: Dict[str, Any] = Field(default_factory=dict)


class SearchResponse(BaseModel):
    """Paginated, federated search response."""
    query: str
    categories_searched: List[str]
    total: int
    page: int
    pages: int
    limit: int
    results: List[SearchResult]
