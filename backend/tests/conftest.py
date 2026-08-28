import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.main import app
from app.db.session import Base, get_db
from app.models.union import Union
from app.models.user import User
from app.models.profile import Profile

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


# Overwrite dependency injection globally
app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_database():
    # Build database schema tables in memory
    Base.metadata.create_all(bind=engine)
    
    db = TestingSessionLocal()
    mock_union = Union(
        name_en="Baniachong Sadar",
        name_bn="বানিয়াচং সদর",
        upazila="Baniachong",
        district="Habiganj",
        bkash_number="01711223344",
        nagad_number="01811223344"
    )
    db.add(mock_union)
    db.commit()
    db.refresh(mock_union)
    
    pytest.union_id = str(mock_union.id)
    db.close()
    
    yield
    
    # Drop all tables after test run
    Base.metadata.drop_all(bind=engine)
