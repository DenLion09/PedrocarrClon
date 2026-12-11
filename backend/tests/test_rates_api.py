import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Destination, ExchangeRate, Rate, Route
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

RATES_URL = "/api/v1/rates/"
QUOTE_URL = "/api/v1/rates/quote/"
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
def route():
    origen = Destination.objects.create(nombre="La Habana", provincia="La Habana")
    destino = Destination.objects.create(nombre="Varadero", provincia="Matanzas")
    return Route.objects.create(
        origen=origen,
        destino=destino,
        duracion_min=120,
        distancia_km="140.0",
    )


@pytest.fixture
def rate(route):
    return Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )


def test_list_requires_superuser(admin):
    assert APIClient().get(RATES_URL).status_code == 403


def test_list_supports_filters(auth_client, admin, rate, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.USD,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="12.00",
        vigente_desde="2026-01-01",
        vigente_hasta="2026-06-30",
    )
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.NINO,
        precio="900.00",
        vigente_desde="2026-01-01",
        is_active=False,
    )

    by_currency = auth_client.get(RATES_URL, {"moneda": "usd"})
    assert [item["moneda"] for item in by_currency.json()["results"]] == ["USD"]

    by_type = auth_client.get(RATES_URL, {"tipo_pasajero": "nino"})
    assert [item["tipo_pasajero"] for item in by_type.json()["results"]] == ["nino"]

    active_only = auth_client.get(RATES_URL, {"is_active": "true"})
    assert active_only.json()["count"] == 2

    by_route = auth_client.get(RATES_URL, {"ruta": route.pk})
    assert by_route.json()["count"] == 3

    vigente = auth_client.get(RATES_URL, {"vigente": "2026-08-01"})
    assert vigente.json()["count"] == 1
    assert vigente.json()["results"][0]["id"] == rate.pk


def test_vigente_filter_rejects_invalid_date(auth_client, admin):
    response = auth_client.get(RATES_URL, {"vigente": "2026-13-01"})

    assert response.status_code == 400
    assert "vigente" in response.json()


def test_create_rate_and_log_audit(auth_client, admin, route):
    response = auth_client.post(
        RATES_URL,
        {
            "ruta": route.pk,
            "moneda": "USD",
            "tipo_pasajero": "adulto",
            "precio": "12.50",
            "vigente_desde": "2026-01-01",
            "vigente_hasta": "2026-12-31",
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["precio"] == "12.50"
    assert body["ruta_detalle"]["origen"]["nombre"] == "La Habana"
    assert body["tipo_pasajero_display"] == "Adulto"

    created = Rate.objects.get(precio="12.50")
    audit = AuditLog.objects.get(accion="rate.create")
    assert audit.entidad_id == str(created.pk)
    assert audit.detalle["moneda"] == "USD"


def test_create_rejects_overlapping_vigencia(auth_client, admin, rate):
    response = auth_client.post(
        RATES_URL,
        {
            "ruta": rate.ruta_id,
            "moneda": "CUP",
            "tipo_pasajero": "adulto",
            "precio": "1600.00",
            "vigente_desde": "2026-06-01",
            "vigente_hasta": "2026-12-31",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "vigente_desde" in response.json()
    assert Rate.objects.count() == 1


def test_create_allows_adjacent_and_different_currency_rates(auth_client, admin, rate):
    rate.vigente_hasta = "2026-12-30"
    rate.save(update_fields=["vigente_hasta"])

    adjacent = auth_client.post(
        RATES_URL,
        {
            "ruta": rate.ruta_id,
            "moneda": "CUP",
            "tipo_pasajero": "adulto",
            "precio": "1800.00",
            "vigente_desde": "2026-12-31",
        },
        format="json",
    )
    assert adjacent.status_code == 201

    other_currency = auth_client.post(
        RATES_URL,
        {
            "ruta": rate.ruta_id,
            "moneda": "USD",
            "tipo_pasajero": "adulto",
            "precio": "15.00",
            "vigente_desde": "2026-01-01",
        },
        format="json",
    )
    assert other_currency.status_code == 201


def test_create_allows_overlap_with_inactive_rate(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
        is_active=False,
    )

    response = auth_client.post(
        RATES_URL,
        {
            "ruta": route.pk,
            "moneda": "CUP",
            "tipo_pasajero": "adulto",
            "precio": "1700.00",
            "vigente_desde": "2026-02-01",
        },
        format="json",
    )

    assert response.status_code == 201


def test_activation_checks_overlap(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )
    pending = Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1700.00",
        vigente_desde="2026-03-01",
        is_active=False,
    )

    response = auth_client.patch(f"{RATES_URL}{pending.pk}/", {"is_active": True}, format="json")

    assert response.status_code == 400
    assert "vigente_desde" in response.json()


def test_create_rejects_end_before_start(auth_client, admin, route):
    response = auth_client.post(
        RATES_URL,
        {
            "ruta": route.pk,
            "moneda": "CUP",
            "tipo_pasajero": "adulto",
            "precio": "1500.00",
            "vigente_desde": "2026-06-01",
            "vigente_hasta": "2026-05-01",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "vigente_hasta" in response.json()


def test_create_rejects_non_positive_price(auth_client, admin, route):
    response = auth_client.post(
        RATES_URL,
        {
            "ruta": route.pk,
            "moneda": "CUP",
            "tipo_pasajero": "adulto",
            "precio": "0.00",
            "vigente_desde": "2026-01-01",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "precio" in response.json()


def test_update_and_deactivate_rate_logs_audit(auth_client, admin, rate):
    response = auth_client.patch(
        f"{RATES_URL}{rate.pk}/", {"precio": "1750.00", "is_active": False}, format="json"
    )

    assert response.status_code == 200
    rate.refresh_from_db()
    assert rate.precio == 1750
    assert rate.is_active is False
    assert AuditLog.objects.filter(accion="rate.deactivate", entidad_id=str(rate.pk)).exists()


def test_delete_rate_logs_audit(auth_client, admin, rate):
    response = auth_client.delete(f"{RATES_URL}{rate.pk}/")

    assert response.status_code == 204
    assert not Rate.objects.filter(pk=rate.pk).exists()
    assert AuditLog.objects.filter(accion="rate.delete").exists()


def test_quote_requires_superuser(admin):
    assert APIClient().post(QUOTE_URL, {}, format="json").status_code == 403


def test_quote_calculates_total_per_passenger_type(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.NINO,
        precio="900.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 2,
            "ninos": 1,
        },
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == "3900.00"
    assert body["lineas"] == [
        {
            "tipo_pasajero": "adulto",
            "cantidad": 2,
            "precio_unitario": "1500.00",
            "subtotal": "3000.00",
            "tarifa_id": body["lineas"][0]["tarifa_id"],
        },
        {
            "tipo_pasajero": "nino",
            "cantidad": 1,
            "precio_unitario": "900.00",
            "subtotal": "900.00",
            "tarifa_id": body["lineas"][1]["tarifa_id"],
        },
    ]
    assert body["equivalente"] is None


def test_create_cargo_rate(auth_client, admin, route):
    response = auth_client.post(
        RATES_URL,
        {
            "ruta": route.pk,
            "moneda": "CUP",
            "tipo_pasajero": "carga_sin_acompanante",
            "precio": "500.00",
            "vigente_desde": "2026-01-01",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.json()["tipo_pasajero_display"] == "Carga sin acompañante"


def test_quote_multiplies_cargo_rate_by_bultos(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.CARGA_SIN_ACOMPANANTE,
        precio="500.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 1,
            "bultos": 3,
        },
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == "3000.00"
    assert body["lineas"][1] == {
        "tipo_pasajero": "carga_sin_acompanante",
        "cantidad": 3,
        "precio_unitario": "500.00",
        "subtotal": "1500.00",
        "tarifa_id": body["lineas"][1]["tarifa_id"],
    }


def test_quote_allows_only_cargo(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.CARGA_SIN_ACOMPANANTE,
        precio="500.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 0,
            "bultos": 2,
        },
        format="json",
    )

    assert response.status_code == 200, response.json()
    assert response.json()["total"] == "1000.00"


def test_quote_rejects_bultos_without_cargo_rate(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 1,
            "bultos": 2,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "carga sin acompañante" in response.json()["detail"]


def test_quote_converts_total_with_latest_exchange_rate(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )
    ExchangeRate.objects.create(
        moneda_origen="CUP",
        moneda_destino="USD",
        tasa="0.004000",
        fecha="2026-08-01",
    )
    ExchangeRate.objects.create(
        moneda_origen="CUP",
        moneda_destino="USD",
        tasa="0.004200",
        fecha="2026-08-10",
    )
    ExchangeRate.objects.create(
        moneda_origen="CUP",
        moneda_destino="USD",
        tasa="0.009000",
        fecha="2026-09-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 3,
            "moneda_equivalente": "USD",
        },
        format="json",
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == "4500.00"
    assert body["equivalente"] == {"moneda": "USD", "tasa": "0.004200", "total": "18.90"}


def test_quote_rejects_missing_vigente_rate(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
        vigente_hasta="2026-06-30",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 1,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "tarifa vigente" in response.json()["detail"]


def test_quote_ignores_inactive_rates(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
        is_active=False,
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 1,
        },
        format="json",
    )

    assert response.status_code == 400


def test_quote_requires_at_least_one_passenger(auth_client, admin, route):
    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 0,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "detail" in response.json()


def test_quote_rejects_conversion_without_exchange_rate(auth_client, admin, route):
    Rate.objects.create(
        ruta=route,
        moneda=Rate.Moneda.CUP,
        tipo_pasajero=Rate.TipoPasajero.ADULTO,
        precio="1500.00",
        vigente_desde="2026-01-01",
    )

    response = auth_client.post(
        QUOTE_URL,
        {
            "ruta": route.pk,
            "fecha_viaje": "2026-08-15",
            "moneda": "CUP",
            "adultos": 1,
            "moneda_equivalente": "EUR",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "moneda_equivalente" in response.json()
