from contextlib import contextmanager

from database.init_auth import init_auth_system
from database.models import User
from services.auth_service import AuthService, RoleCRUD


def test_init_auth_creates_default_dev_user_with_admin_role(db_session, monkeypatch):
    @contextmanager
    def override_get_db():
        yield db_session

    monkeypatch.setattr("database.init_auth.get_db", override_get_db)
    monkeypatch.setenv("SECRET_KEY", "test-secret-key-1234567890123456789012")
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("DISABLE_DEFAULT_DEV_USER", "false")
    monkeypatch.setenv("ENFORCE_DEFAULT_DEV_CREDENTIALS", "true")

    init_auth_system()

    user = db_session.query(User).filter(User.email == "user@dreamcatcher.local").first()
    assert user is not None
    role_names = {role.name for role in user.roles}
    assert {"user", "admin"}.issubset(role_names)


def test_init_auth_sync_adds_admin_role_to_existing_default_user(db_session, monkeypatch):
    @contextmanager
    def override_get_db():
        yield db_session

    monkeypatch.setattr("database.init_auth.get_db", override_get_db)
    monkeypatch.setenv("SECRET_KEY", "test-secret-key-1234567890123456789012")
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("DISABLE_DEFAULT_DEV_USER", "false")
    monkeypatch.setenv("ENFORCE_DEFAULT_DEV_CREDENTIALS", "true")

    role_crud = RoleCRUD(db_session)
    role_crud.create_default_roles()

    auth_service = AuthService("test-secret-key-1234567890123456789012", db_session)
    auth_service.create_user(
        email="user@dreamcatcher.local",
        username="user",
        full_name="Default User",
        password="password",
        roles=["user"],
    )

    init_auth_system()

    updated_user = db_session.query(User).filter(User.email == "user@dreamcatcher.local").first()
    role_names = {role.name for role in updated_user.roles}
    assert {"user", "admin"}.issubset(role_names)
