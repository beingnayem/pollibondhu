#!/usr/bin/env python3
"""Verify the configured database with a read-only query.

Run with the same environment variables used by the backend:
    PYTHONPATH=. python scripts/check_database_connection.py
"""

import sys
from pathlib import Path

# Allow direct execution from the repository root without requiring PYTHONPATH.
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings


def main() -> None:
    engine = create_engine(settings.get_database_url(), pool_pre_ping=True)
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as error:
        # Keep connection details and credentials out of CI/deployment logs.
        cause = getattr(error, "orig", error)
        detail = str(cause).splitlines()[0]
        raise SystemExit(
            f"Database connection failed ({error.__class__.__name__}): {detail}"
        )
    finally:
        engine.dispose()

    print("Database connection successful")


if __name__ == "__main__":
    main()
