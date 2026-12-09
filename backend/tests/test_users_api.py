import json

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

USERS_URL = "/api/v1/users/"
PASSWORD = "ClaveSegura123"


@pytest.fixture
def admin():
    return User.objects.create_superuser(
        email="admin@example.com", password=PASSWORD, nombre="Admin"
    )


@pytest.fixture
def other_admin():
    return User.objects.create_superuser(email="otro@example.com", password=PASSWORD, nombre="Otro")


@pytest.fixture
def auth_client(admin):
    client = APIClient()
    client.force_login(admin)
    return client


def test_list_requires_superuser(admin):
    anonymous = APIClient()
    assert anonymous.get(USERS_URL).status_code == 403

    User.objects.create_user(email="staff@example.com", password=PASSWORD, is_staff=True)
    staff = APIClient()
    staff.force_login(User.objects.get(email="staff@example.com"))
    assert staff.get(USERS_URL).status_code == 403


def test_list_is_paginated_and_never_exposes_passwords(auth_client, admin):
    User.objects.bulk_create(
        [
            User(
                email=f"user{i:03d}@example.com",
                nombre=f"Usuario {i}",
                tipo=User.TipoUsuario.ADMIN,
                is_superuser=True,
                is_staff=True,
                is_active=True,
            )
            for i in range(26)
        ]
    )

    response = auth_client.get(USERS_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["count"] == 27
    assert len(body["results"]) == 25
    assert all("password" not in user for user in body["results"])


def test_list_supports_search_and_active_filter(auth_client, admin):
    inactive = User.objects.create_superuser(
        email="ana.inactiva@example.com", password=PASSWORD, nombre="Ana Inactiva"
    )
    inactive.is_active = False
    inactive.save(update_fields=["is_active"])

    search = auth_client.get(USERS_URL, {"search": "ana"})
    assert search.status_code == 200
    assert [user["email"] for user in search.json()["results"]] == ["ana.inactiva@example.com"]

    active_only = auth_client.get(USERS_URL, {"is_active": "true"})
    assert active_only.json()["count"] == 1

    inactive_only = auth_client.get(USERS_URL, {"is_active": "false"})
    assert [user["email"] for user in inactive_only.json()["results"]] == [
        "ana.inactiva@example.com"
    ]


def test_list_filters_by_user_type(auth_client, admin):
    User.objects.create_user(
        email="cliente.filtro@example.com",
        nombre="Cliente Filtro",
        tipo=User.TipoUsuario.CLIENTE,
    )

    clientes = auth_client.get(USERS_URL, {"tipo": "cliente"})
    assert clientes.status_code == 200
    assert [user["email"] for user in clientes.json()["results"]] == ["cliente.filtro@example.com"]

    admins = auth_client.get(USERS_URL, {"tipo": "admin"})
    assert [user["email"] for user in admins.json()["results"]] == ["admin@example.com"]


def test_create_user_forces_superuser_flags_and_logs_audit(auth_client, admin):
    response = auth_client.post(
        USERS_URL,
        {
            "email": "Nuevo@Example.com",
            "nombre": "Nuevo Admin",
            "tipo": "admin",
            "password": PASSWORD,
            "is_active": True,
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "nuevo@example.com"
    assert body["tipo"] == "admin"
    assert "password" not in body

    created = User.objects.get(email="nuevo@example.com")
    assert created.is_superuser is True
    assert created.is_staff is True
    assert created.tipo == User.TipoUsuario.ADMIN
    assert created.check_password(PASSWORD)

    audit = AuditLog.objects.get(accion="user.create")
    assert audit.usuario == admin
    assert audit.entidad_id == str(created.pk)
    assert "password" not in json.dumps(audit.detalle).lower()


def test_create_rejects_duplicate_email_case_insensitive(auth_client, admin):
    response = auth_client.post(
        USERS_URL,
        {
            "email": "ADMIN@example.com",
            "nombre": "Duplicado",
            "tipo": "admin",
            "password": PASSWORD,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["email"] == ["Ya existe un usuario con este correo."]


def test_create_admin_requires_password(auth_client, admin):
    response = auth_client.post(
        USERS_URL,
        {
            "email": "sinclave@example.com",
            "nombre": "Sin Clave",
            "tipo": "admin",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "password" in response.json()


def test_create_client_without_password(auth_client, admin):
    response = auth_client.post(
        USERS_URL,
        {
            "email": "cliente@example.com",
            "nombre": "Cliente de Prueba",
            "tipo": "cliente",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.json()["tipo"] == "cliente"

    created = User.objects.get(email="cliente@example.com")
    assert created.tipo == User.TipoUsuario.CLIENTE
    assert created.is_superuser is False
    assert created.is_staff is False
    assert created.is_active is True
    assert created.has_usable_password() is False


def test_create_rejects_weak_password(auth_client, admin):
    response = auth_client.post(
        USERS_URL,
        {
            "email": "debil@example.com",
            "nombre": "Débil",
            "tipo": "admin",
            "password": "12345678",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "password" in response.json()


def test_update_email_and_name(auth_client, admin, other_admin):
    response = auth_client.patch(
        f"{USERS_URL}{other_admin.pk}/",
        {"nombre": "Otro Admin", "email": "OTRO@example.com"},
        format="json",
    )

    assert response.status_code == 200
    other_admin.refresh_from_db()
    assert other_admin.nombre == "Otro Admin"
    assert other_admin.email == "otro@example.com"
    assert AuditLog.objects.filter(accion="user.update").exists()


def test_update_rejects_email_of_another_user(auth_client, admin, other_admin):
    response = auth_client.patch(
        f"{USERS_URL}{other_admin.pk}/",
        {"email": "ADMIN@example.com"},
        format="json",
    )

    assert response.status_code == 400
    assert "email" in response.json()


def test_cannot_deactivate_last_active_superuser(auth_client, admin):
    response = auth_client.patch(f"{USERS_URL}{admin.pk}/", {"is_active": False}, format="json")

    assert response.status_code == 400
    assert "último administrador" in response.json()["is_active"][0]

    admin.refresh_from_db()
    assert admin.is_active is True


def test_cannot_deactivate_own_account_when_others_exist(auth_client, admin, other_admin):
    response = auth_client.patch(f"{USERS_URL}{admin.pk}/", {"is_active": False}, format="json")

    assert response.status_code == 400
    assert "propia cuenta" in response.json()["is_active"][0]


def test_can_deactivate_and_reactivate_another_admin(auth_client, admin, other_admin):
    response = auth_client.patch(
        f"{USERS_URL}{other_admin.pk}/", {"is_active": False}, format="json"
    )

    assert response.status_code == 200
    other_admin.refresh_from_db()
    assert other_admin.is_active is False
    assert AuditLog.objects.filter(accion="user.deactivate").exists()

    reactivate = auth_client.patch(
        f"{USERS_URL}{other_admin.pk}/", {"is_active": True}, format="json"
    )

    assert reactivate.status_code == 200
    other_admin.refresh_from_db()
    assert other_admin.is_active is True


def test_admin_can_trigger_password_reset_email(auth_client, admin, other_admin, mailoutbox):
    response = auth_client.post(f"{USERS_URL}{other_admin.pk}/reset-password/")

    assert response.status_code == 202
    assert len(mailoutbox) == 1
    assert mailoutbox[0].to == [other_admin.email]

    audit = AuditLog.objects.get(accion="user.password_reset_requested")
    assert audit.usuario == admin
    assert audit.detalle == {"origen": "admin"}


def test_password_reset_email_requires_active_user(auth_client, admin, other_admin, mailoutbox):
    other_admin.is_active = False
    other_admin.save(update_fields=["is_active"])

    response = auth_client.post(f"{USERS_URL}{other_admin.pk}/reset-password/")

    assert response.status_code == 400
    assert mailoutbox == []


def test_password_reset_email_returns_404_for_unknown_user(auth_client, admin, mailoutbox):
    response = auth_client.post(f"{USERS_URL}99999/reset-password/")

    assert response.status_code == 404
    assert mailoutbox == []


def test_client_can_trigger_password_reset_email(auth_client, admin, mailoutbox):
    cliente = User.objects.create_user(
        email="cliente.reset@example.com",
        nombre="Cliente Reset",
        tipo=User.TipoUsuario.CLIENTE,
    )

    response = auth_client.post(f"{USERS_URL}{cliente.pk}/reset-password/")

    assert response.status_code == 202
    assert len(mailoutbox) == 1
    assert mailoutbox[0].to == [cliente.email]
    assert AuditLog.objects.filter(
        accion="user.password_reset_requested", entidad_id=str(cliente.pk)
    ).exists()


def test_users_cannot_be_deleted(auth_client, admin, other_admin):
    response = auth_client.delete(f"{USERS_URL}{other_admin.pk}/")

    assert response.status_code == 405
    assert User.objects.filter(pk=other_admin.pk).exists()


def test_users_do_not_accept_put(auth_client, admin, other_admin):
    response = auth_client.put(
        f"{USERS_URL}{other_admin.pk}/",
        {"email": other_admin.email, "nombre": "X", "is_active": True},
        format="json",
    )

    assert response.status_code == 405
