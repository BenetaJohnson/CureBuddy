import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db

# Setup a clean temporary database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# Override get_db dependency
def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(autouse=True)
def run_around_tests():
    # Setup tables before test
    Base.metadata.create_all(bind=engine)
    yield
    # Drop tables after test
    Base.metadata.drop_all(bind=engine)

def test_health_check():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_register_tenant_and_user():
    # 1. Register Tenant
    tenant_payload = {
        "name": "General Hospital",
        "domain": "generalhospital.com",
        "tenant_type": "hospital",
        "subscription": "professional"
    }
    t_response = client.post("/api/auth/register-tenant", json=tenant_payload)
    assert t_response.status_code == 201
    tenant_id = t_response.json()["id"]
    
    # 2. Register Patient User
    user_payload = {
        "email": "john.doe@gmail.com",
        "password": "securepassword123",
        "name": "John Doe",
        "role": "patient",
        "tenant_id": tenant_id
    }
    u_response = client.post("/api/auth/register-user", json=user_payload)
    assert u_response.status_code == 201
    assert u_response.json()["email"] == "john.doe@gmail.com"
    assert u_response.json()["role"] == "patient"

    # 3. Authenticate User
    login_payload = {
        "email": "john.doe@gmail.com",
        "password": "securepassword123"
    }
    l_response = client.post("/api/auth/login", json=login_payload)
    assert l_response.status_code == 200
    assert "access_token" in l_response.json()
    token = l_response.json()["access_token"]
    
    # 4. Fetch me
    headers = {"Authorization": f"Bearer {token}"}
    me_response = client.get("/api/auth/me", headers=headers)
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "john.doe@gmail.com"
    assert me_response.json()["tenant_name"] == "General Hospital"
