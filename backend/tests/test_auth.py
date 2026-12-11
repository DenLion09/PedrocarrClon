import json
import re

import pytest
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

LOGIN_URL = "/api/v1/auth/login/"
LOGOUT_URL = "/api/v1/auth/logout/"
ME_URL = "/api/v1/auth/me/"
CSRF_URL = "/api/v1/auth/csrf/"
RESET_URL = "/api/v1/auth/password-reset/"
RESET_CONFIRM_URL = "/api/v1/auth/password-reset/confirm/"

PASSWORD = "ClaveSegura123"
NEW_PASSWORD = "NuevaClave2026"


@pytest.fixture
def admin():
    return User.objects.create_superuser(
        email="admin@example.com", password=PASSWORD, nombre="Admin"
    )


@pytest.fixture
def api_client():
    return APIClient()


def _login(api_client, email="admin@example.com", password=PASSWORD):
    return api_client.post(LOGIN_URL, {"email": email, "password": password}, format="json")


def test_csrf_endpoint_sets_cookie(api_client):
    response = api_client.get(CSRF_URL)

    assert response.status_code == 200
    assert response.json()["csrfToken"]
    assert "csrftoken" in response.cookies


def test_login_success_is_case_insensitive_and_exposes_me(api_client, admin):
    response = _login(api_client, email="ADMIN@Example.com")

    assert response.status_code == 200
    assert response.json()["email"] == "admin@example.com"
    assert "password" not in response.json()

    me = api_client.get(ME_URL)
    assert me.status_code == 200
    assert me.json()["id"] == admin.id

    assert AuditLog.objects.filter(accion="auth.login", usuario=admin).exists()


def test_login_sets_session_cookie_that_expires_on_browser_close(api_client, admin):
    response = _login(api_client)

    assert response.status_code == 200
    session_cookie = response.cookies["sessionid"]
    assert not session_cookie["max-age"]
    assert not session_cookie["expires"]


def test_login_rejects_wrong_password(api_client, admin):
    response = _login(api_client, password="Incorrecta123")

    assert response.status_code == 401
    assert response.json()["detail"] == "Correo o contraseña incorrectos."


def test_failed_login_is_audited_without_password(api_client, admin):
    response = _login(api_client, password="Incorrecta123")

    assert response.status_code == 401
    audit = AuditLog.objects.get(accion="auth.login_failed")
    assert audit.usuario is None
    assert audit.detalle["email"] == "admin@example.com"
    assert "Incorrecta123" not in json.dumps(audit.detalle)


def test_login_rejects_inactive_user(api_client, admin):
    admin.is_active = False
    admin.save(update_fields=["is_active"])

    response = _login(api_client)

    assert response.status_code == 403
    assert "desactivada" in response.json()["detail"]


def test_login_rejects_non_superuser(api_client):
    User.objects.create_user(
        email="staff@example.com",
        password=PASSWORD,
        is_staff=True,
        is_active=True,
        tipo=User.TipoUsuario.CLIENTE,
    )

    response = _login(api_client, email="staff@example.com")

    assert response.status_code == 403
    assert "administradores" in response.json()["detail"]


def test_login_rejects_client_with_superuser_flag(api_client):
    User.objects.create_user(
        email="cliente@example.com",
        password=PASSWORD,
        is_superuser=True,
        is_staff=True,
        tipo=User.TipoUsuario.CLIENTE,
    )

    response = _login(api_client, email="cliente@example.com")

    assert response.status_code == 403
    assert "administradores" in response.json()["detail"]


def test_login_is_throttled(api_client, admin):
    for _ in range(5):
        assert _login(api_client, password="Incorrecta123").status_code == 401

    assert _login(api_client, password="Incorrecta123").status_code == 429


def test_me_requires_authentication(api_client):
    assert api_client.get(ME_URL).status_code == 403


def test_logout_closes_session(api_client, admin):
    api_client.force_login(admin)

    response = api_client.post(LOGOUT_URL)

    assert response.status_code == 204
    assert api_client.get(ME_URL).status_code == 403
    assert AuditLog.objects.filter(accion="auth.logout", usuario=admin).exists()


def test_authenticated_mutations_require_csrf(admin):
    client = APIClient(enforce_csrf_checks=True)
    client.force_login(admin)

    without_token = client.patch(
        f"/api/v1/users/{admin.pk}/", {"nombre": "Sin token"}, format="json"
    )
    assert without_token.status_code == 403

    token = client.get(CSRF_URL).json()["csrfToken"]
    with_token = client.patch(
        f"/api/v1/users/{admin.pk}/",
        {"nombre": "Con token"},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert with_token.status_code == 200


def test_password_reset_request_sends_email_and_confirms(api_client, admin, mailoutbox):
    response = api_client.post(RESET_URL, {"email": "ADMIN@example.com"}, format="json")

    assert response.status_code == 202
    assert len(mailoutbox) == 1
    assert mailoutbox[0].to == ["admin@example.com"]

    match = re.search(r"uid=([^&]+)&token=([^&\s]+)", mailoutbox[0].body)
    assert match is not None
    uid, token = match.groups()

    confirm = api_client.post(
        RESET_CONFIRM_URL,
        {"uid": uid, "token": token, "password": NEW_PASSWORD},
        format="json",
    )

    assert confirm.status_code == 200
    admin.refresh_from_db()
    assert admin.check_password(NEW_PASSWORD)

    # El token es de un solo uso: el cambio de contraseña lo invalida.
    reused = api_client.post(
        RESET_CONFIRM_URL,
        {"uid": uid, "token": token, "password": NEW_PASSWORD},
        format="json",
    )
    assert reused.status_code == 400

    assert AuditLog.objects.filter(accion="auth.password_reset_completed", usuario=admin).exists()
    audit = AuditLog.objects.get(accion="auth.password_reset_completed")
    assert "password" not in json.dumps(audit.detalle).lower()


def test_client_can_reset_password_but_cannot_login(api_client, mailoutbox):
    cliente = User.objects.create_user(
        email="cliente.reset@example.com",
        nombre="Cliente Reset",
        tipo=User.TipoUsuario.CLIENTE,
    )

    requested = api_client.post(RESET_URL, {"email": cliente.email}, format="json")
    assert requested.status_code == 202
    assert len(mailoutbox) == 1

    match = re.search(r"uid=([^&]+)&token=([^&\s]+)", mailoutbox[0].body)
    assert match is not None
    uid, token = match.groups()

    confirm = api_client.post(
        RESET_CONFIRM_URL,
        {"uid": uid, "token": token, "password": NEW_PASSWORD},
        format="json",
    )

    assert confirm.status_code == 200
    cliente.refresh_from_db()
    assert cliente.check_password(NEW_PASSWORD)

    login = _login(api_client, email=cliente.email, password=NEW_PASSWORD)
    assert login.status_code == 403
    assert "administradores" in login.json()["detail"]


def test_password_reset_request_does_not_reveal_unknown_email(api_client, mailoutbox):
    response = api_client.post(RESET_URL, {"email": "nadie@example.com"}, format="json")

    assert response.status_code == 202
    assert mailoutbox == []


def test_password_reset_request_ignores_inactive_user(api_client, admin, mailoutbox):
    admin.is_active = False
    admin.save(update_fields=["is_active"])

    response = api_client.post(RESET_URL, {"email": admin.email}, format="json")

    assert response.status_code == 202
    assert mailoutbox == []


def test_password_reset_confirm_rejects_invalid_token(api_client, admin):
    uid = urlsafe_base64_encode(force_bytes(admin.pk))

    response = api_client.post(
        RESET_CONFIRM_URL,
        {"uid": uid, "token": "invalido", "password": NEW_PASSWORD},
        format="json",
    )

    assert response.status_code == 400
    assert "token" in response.json()


def test_password_reset_confirm_validates_password_strength(api_client, admin, mailoutbox):
    api_client.post(RESET_URL, {"email": admin.email}, format="json")
    match = re.search(r"uid=([^&]+)&token=([^&\s]+)", mailoutbox[0].body)
    uid, token = match.groups()

    response = api_client.post(
        RESET_CONFIRM_URL,
        {"uid": uid, "token": token, "password": "12345678"},
        format="json",
    )

    assert response.status_code == 400
    assert "password" in response.json()
