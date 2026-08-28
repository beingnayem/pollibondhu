from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from typing import Generator
from app.core.config import settings

# Create engine with database URL
engine = create_engine(
    settings.get_database_url(),
    pool_pre_ping=True,  # checks connection health before utilizing
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator:
    """
    Dependency to get a local database session.
    Ensures that sessions are properly closed after request completion.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
