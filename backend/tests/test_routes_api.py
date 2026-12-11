import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Destination, Rate, Route
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

ROUTES_URL = "/api/v1/routes/"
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
def destinations():
    return (
        Destination.objects.create(nombre="La Habana", provincia="La Habana"),
        Destination.objects.create(nombre="Varadero", provincia="Matanzas"),
    )


@pytest.fixture
def route(destinations):
    origen, destino = destinations
    return Route.objects.create(
        origen=origen,
        destino=destino,
        tipo_transporte=Route.TipoTransporte.OMNIBUS,
        duracion_min=120,
        distancia_km="140.0",
    )


def test_list_requires_superuser(admin):
    assert APIClient().get(ROUTES_URL).status_code == 403

    staff = User.objects.create_user(email="staff@example.com", password=PASSWORD, is_staff=True)
    client = APIClient()
    client.force_login(staff)
    assert client.get(ROUTES_URL).status_code == 403


def test_list_is_paginated_and_ordered(auth_client, admin, destinations):
    origen, _ = destinations
    for i in range(26):
        destino = Destination.objects.create(nombre=f"Destino {i:03d}", provincia="Cuba")
        Route.objects.create(
            origen=origen,
            destino=destino,
            duracion_min=60 + i,
            distancia_km="10.0",
        )

    response = auth_client.get(ROUTES_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["count"] == 26
    assert len(body["results"]) == 25
    assert body["results"][0]["origen_detalle"]["nombre"] == "La Habana"
    assert body["results"][0]["destino_detalle"]["nombre"] == "Destino 000"


def test_list_supports_filters_and_search(auth_client, admin, destinations):
    origen, destino = destinations
    other = Destination.objects.create(nombre="Trinidad", provincia="Sancti Spíritus")
    active = Route.objects.create(
        origen=origen, destino=destino, duracion_min=120, distancia_km="140.0"
    )
    inactive = Route.objects.create(
        origen=destino,
        destino=other,
        duracion_min=240,
        distancia_km="300.0",
        is_active=False,
    )

    by_origin = auth_client.get(ROUTES_URL, {"origen": origen.pk})
    assert [item["id"] for item in by_origin.json()["results"]] == [active.pk]

    by_destination = auth_client.get(ROUTES_URL, {"destino": other.pk})
    assert [item["id"] for item in by_destination.json()["results"]] == [inactive.pk]

    only_inactive = auth_client.get(ROUTES_URL, {"is_active": "false"})
    assert [item["id"] for item in only_inactive.json()["results"]] == [inactive.pk]

    search = auth_client.get(ROUTES_URL, {"search": "trinidad"})
    assert [item["id"] for item in search.json()["results"]] == [inactive.pk]


def test_create_route_and_log_audit(auth_client, admin, destinations):
    origen, destino = destinations

    response = auth_client.post(
        ROUTES_URL,
        {
            "origen": origen.pk,
            "destino": destino.pk,
            "tipo_transporte": "minibus",
            "duracion_min": 150,
            "distancia_km": "140.5",
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["tipo_transporte_display"] == "Minibús"
    assert body["origen_detalle"]["nombre"] == "La Habana"
    assert body["is_active"] is True

    route = Route.objects.get(tipo_transporte="minibus")
    audit = AuditLog.objects.get(accion="route.create")
    assert audit.usuario == admin
    assert audit.entidad_id == str(route.pk)
    assert audit.detalle["destino"] == "Varadero"


def test_create_rejects_same_origin_and_destination(auth_client, admin, destinations):
    origen, _ = destinations

    response = auth_client.post(
        ROUTES_URL,
        {
            "origen": origen.pk,
            "destino": origen.pk,
            "duracion_min": 120,
            "distancia_km": "140.0",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "destino" in response.json()
    assert Route.objects.count() == 0


def test_create_rejects_duplicate_route(auth_client, admin, route):
    response = auth_client.post(
        ROUTES_URL,
        {
            "origen": route.origen_id,
            "destino": route.destino_id,
            "tipo_transporte": "omnibus",
            "duracion_min": 90,
            "distancia_km": "100.0",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "non_field_errors" in response.json()


def test_create_rejects_invalid_duration_and_distance(auth_client, admin, destinations):
    origen, destino = destinations

    response = auth_client.post(
        ROUTES_URL,
        {
            "origen": origen.pk,
            "destino": destino.pk,
            "duracion_min": 0,
            "distancia_km": "0.0",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "duracion_min" in response.json()
    assert "distancia_km" in response.json()


def test_update_route_and_log_deactivation(auth_client, admin, route):
    response = auth_client.patch(
        f"{ROUTES_URL}{route.pk}/",
        {"is_active": False, "duracion_min": 130},
        format="json",
    )

    assert response.status_code == 200
    route.refresh_from_db()
    assert route.is_active is False
    assert route.duracion_min == 130
    assert AuditLog.objects.filter(accion="route.deactivate", entidad_id=str(route.pk)).exists()


def test_delete_route_with_rates_is_blocked(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.delete(f"{ROUTES_URL}{route.pk}/")

    assert response.status_code == 400
    assert "tarifas" in response.json()["detail"]
    assert Route.objects.filter(pk=route.pk).exists()


def test_delete_route_and_log_audit(auth_client, admin, route):
    route_id = route.pk

    response = auth_client.delete(f"{ROUTES_URL}{route_id}/")

    assert response.status_code == 204
    assert not Route.objects.filter(pk=route_id).exists()
    audit = AuditLog.objects.get(accion="route.delete")
    assert audit.entidad_id == str(route_id)


def test_put_is_not_allowed(auth_client, admin, route):
    response = auth_client.put(
        f"{ROUTES_URL}{route.pk}/",
        {
            "origen": route.origen_id,
            "destino": route.destino_id,
            "duracion_min": 1,
            "distancia_km": "1.0",
        },
        format="json",
    )

    assert response.status_code == 405
