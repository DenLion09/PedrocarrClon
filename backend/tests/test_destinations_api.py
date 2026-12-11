import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Destination
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

DESTINATIONS_URL = "/api/v1/destinations/"
PASSWORD = "ClaveSegura123"


@pytest.fixture
def admin():
    return User.objects.create_superuser(
        email="admin@example.com", password=PASSWORD, nombre="Admin"
    )


@pytest.fixture
def auth_client(admin):
    client = APIClient()
    client.force_login(admin)
    return client


@pytest.fixture
def destination():
    return Destination.objects.create(nombre="La Habana", provincia="La Habana")


def test_list_requires_superuser(admin):
    assert APIClient().get(DESTINATIONS_URL).status_code == 403

    staff = User.objects.create_user(email="staff@example.com", password=PASSWORD, is_staff=True)
    client = APIClient()
    client.force_login(staff)
    assert client.get(DESTINATIONS_URL).status_code == 403


def test_list_is_paginated_and_ordered_by_name(auth_client, admin):
    Destination.objects.bulk_create(
        [Destination(nombre=f"Destino {i:03d}", provincia="La Habana") for i in range(26)]
    )
    Destination.objects.create(nombre="Aaa", provincia="Matanzas")

    response = auth_client.get(DESTINATIONS_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["count"] == 27
    assert len(body["results"]) == 25
    assert body["results"][0]["nombre"] == "Aaa"


def test_list_supports_search_and_filters(auth_client, admin):
    Destination.objects.create(nombre="Varadero", provincia="Matanzas", is_active=True)
    Destination.objects.create(nombre="Baracoa", provincia="Guantánamo", is_active=False)

    search = auth_client.get(DESTINATIONS_URL, {"search": "vara"})
    assert [item["nombre"] for item in search.json()["results"]] == ["Varadero"]

    only_inactive = auth_client.get(DESTINATIONS_URL, {"is_active": "false"})
    assert [item["nombre"] for item in only_inactive.json()["results"]] == ["Baracoa"]

    by_province = auth_client.get(DESTINATIONS_URL, {"provincia": "matanzas"})
    assert [item["nombre"] for item in by_province.json()["results"]] == ["Varadero"]


def test_create_destination_normalizes_name_and_logs_audit(auth_client, admin):
    response = auth_client.post(
        DESTINATIONS_URL,
        {
            "nombre": "  Trinidad  ",
            "provincia": "Sancti Spíritus",
            "descripcion": "Ciudad colonial",
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["nombre"] == "Trinidad"
    assert "pais" not in body
    assert body["is_active"] is True

    destination = Destination.objects.get(nombre="Trinidad")
    audit = AuditLog.objects.get(accion="destination.create")
    assert audit.usuario == admin
    assert audit.entidad_id == str(destination.pk)
    assert audit.detalle["provincia"] == "Sancti Spíritus"


def test_create_rejects_duplicate_name_case_insensitive(auth_client, admin, destination):
    response = auth_client.post(
        DESTINATIONS_URL,
        {"nombre": "la habana", "provincia": "La Habana"},
        format="json",
    )

    assert response.status_code == 400
    assert "nombre" in response.json()
    assert Destination.objects.count() == 1


def test_create_rejects_missing_province(auth_client, admin):
    response = auth_client.post(
        DESTINATIONS_URL,
        {"nombre": "Cienfuegos"},
        format="json",
    )

    assert response.status_code == 400
    assert "provincia" in response.json()


def test_create_accepts_image_upload(auth_client, admin, settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    image = SimpleUploadedFile(
        "playa.png",
        b"\x89PNG\r\n\x1a\nfake-image-bytes",
        content_type="image/png",
    )

    response = auth_client.post(
        DESTINATIONS_URL,
        {"nombre": "Cayo Coco", "provincia": "Ciego de Ávila", "imagen": image},
        format="multipart",
    )

    assert response.status_code == 201
    assert response.json()["imagen"].endswith(".png")
    assert Destination.objects.get(nombre="Cayo Coco").imagen


def test_create_rejects_non_image_extension(auth_client, admin):
    file = SimpleUploadedFile("documento.pdf", b"pdf", content_type="application/pdf")

    response = auth_client.post(
        DESTINATIONS_URL,
        {"nombre": "Remedios", "provincia": "Villa Clara", "imagen": file},
        format="multipart",
    )

    assert response.status_code == 400
    assert "imagen" in response.json()


def test_create_rejects_file_with_spoofed_image_extension(auth_client, admin):
    file = SimpleUploadedFile("malicioso.png", b"#!/bin/sh\necho hola", content_type="image/png")

    response = auth_client.post(
        DESTINATIONS_URL,
        {"nombre": "Trinidad", "provincia": "Sancti Spíritus", "imagen": file},
        format="multipart",
    )

    assert response.status_code == 400
    assert "imagen" in response.json()
    assert Destination.objects.filter(nombre="Trinidad").exists() is False


def test_update_destination_and_log_deactivation(auth_client, admin, destination):
    response = auth_client.patch(
        f"{DESTINATIONS_URL}{destination.pk}/",
        {"nombre": "Habana Vieja", "is_active": False},
        format="json",
    )

    assert response.status_code == 200
    destination.refresh_from_db()
    assert destination.nombre == "Habana Vieja"
    assert destination.is_active is False
    assert AuditLog.objects.filter(
        accion="destination.deactivate", entidad_id=str(destination.pk)
    ).exists()


def test_update_rejects_name_of_another_destination(auth_client, admin, destination):
    other = Destination.objects.create(nombre="Viñales", provincia="Pinar del Río")

    response = auth_client.patch(
        f"{DESTINATIONS_URL}{other.pk}/",
        {"nombre": "LA HABANA"},
        format="json",
    )

    assert response.status_code == 400
    assert "nombre" in response.json()


def test_delete_destination_and_log_audit(auth_client, admin, destination):
    destination_id = destination.pk

    response = auth_client.delete(f"{DESTINATIONS_URL}{destination_id}/")

    assert response.status_code == 204
    assert not Destination.objects.filter(pk=destination_id).exists()
    audit = AuditLog.objects.get(accion="destination.delete")
    assert audit.entidad_id == str(destination_id)


def test_put_is_not_allowed(auth_client, admin, destination):
    response = auth_client.put(
        f"{DESTINATIONS_URL}{destination.pk}/",
        {"nombre": "X", "provincia": "Y"},
        format="json",
    )

    assert response.status_code == 405
