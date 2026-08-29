from unittest.mock import Mock

from app.utils import tracking


def _database_with_results(*results):
    query = Mock()
    query.filter.return_value = query
    query.first.side_effect = results
    db = Mock()
    db.query.return_value = query
    return db, query


def test_tracking_id_retries_after_collision(monkeypatch):
    db, query = _database_with_results(object(), None)
    monkeypatch.setattr(tracking.random, "choices", lambda *_args, **_kwargs: list("ABC123"))

    tracking_id = tracking.generate_unique_tracking_id(db, "Furfuri Nagar", "Citizenship")

    assert tracking_id.startswith("PB-FUR-CIT-")
    assert tracking_id.endswith("ABC123")
    assert query.first.call_count == 2


def test_tracking_id_uses_safe_prefixes_and_final_fallback(monkeypatch):
    db, _query = _database_with_results(*([object()] * 10))
    monkeypatch.setattr(tracking.random, "choices", lambda _population, k: list("Z" * k))

    tracking_id = tracking.generate_unique_tracking_id(db, "!!!", "???")

    assert tracking_id.startswith("PB-UNN-SRV-")
    assert tracking_id.endswith("Z" * 10)
