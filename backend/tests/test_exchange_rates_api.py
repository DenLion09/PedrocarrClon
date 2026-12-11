import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import ExchangeRate
from apps.core.models import AuditLog

pytestmark = pytest.mark.django_db

EXCHANGE_RATES_URL = "/api/v1/exchange-rates/"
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
def exchange_rate():
    return ExchangeRate.objects.create(
        moneda_origen="CUP",
        moneda_destino="USD",
        tasa="0.004200",
        fecha="2026-08-01",
    )


def test_list_requires_superuser(admin):
    assert APIClient().get(EXCHANGE_RATES_URL).status_code == 403


def test_list_is_paginated_and_ordered_by_date_desc(auth_client, admin):
    ExchangeRate.objects.bulk_create(
        [
            ExchangeRate(
                moneda_origen="CUP",
                moneda_destino="USD",
                tasa="0.004200",
                fecha=f"2026-08-{day:02d}",
            )
            for day in range(1, 27)
        ]
    )

    response = auth_client.get(EXCHANGE_RATES_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["count"] == 26
    assert len(body["results"]) == 25
    assert body["results"][0]["fecha"] == "2026-08-26"


def test_list_supports_filters(auth_client, admin, exchange_rate):
    ExchangeRate.objects.create(
        moneda_origen="USD",
        moneda_destino="EUR",
        tasa="0.900000",
        fecha="2026-08-02",
    )

    by_pair = auth_client.get(EXCHANGE_RATES_URL, {"moneda_origen": "cup", "moneda_destino": "usd"})
    assert [item["id"] for item in by_pair.json()["results"]] == [exchange_rate.pk]

    by_date = auth_client.get(EXCHANGE_RATES_URL, {"fecha": "2026-08-02"})
    assert [item["moneda_origen"] for item in by_date.json()["results"]] == ["USD"]


def test_filter_rejects_invalid_date(auth_client, admin):
    response = auth_client.get(EXCHANGE_RATES_URL, {"fecha": "2026-13-01"})

    assert response.status_code == 400
    assert "fecha" in response.json()


def test_create_exchange_rate_and_log_audit(auth_client, admin):
    response = auth_client.post(
        EXCHANGE_RATES_URL,
        {
            "moneda_origen": "USD",
            "moneda_destino": "CUP",
            "tasa": "240.000000",
            "fecha": "2026-08-10",
        },
        format="json",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["tasa"] == "240.000000"

    created = ExchangeRate.objects.get(moneda_origen="USD", moneda_destino="CUP")
    audit = AuditLog.objects.get(accion="exchange_rate.create")
    assert audit.entidad_id == str(created.pk)
    assert audit.detalle["tasa"] == "240.000000"


def test_create_rejects_same_currency(auth_client, admin):
    response = auth_client.post(
        EXCHANGE_RATES_URL,
        {
            "moneda_origen": "CUP",
            "moneda_destino": "CUP",
            "tasa": "1.000000",
            "fecha": "2026-08-10",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "moneda_destino" in response.json()


def test_create_rejects_duplicate_pair_and_date(auth_client, admin, exchange_rate):
    response = auth_client.post(
        EXCHANGE_RATES_URL,
        {
            "moneda_origen": "CUP",
            "moneda_destino": "USD",
            "tasa": "0.005000",
            "fecha": "2026-08-01",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "non_field_errors" in response.json()


def test_create_allows_same_pair_on_another_date(auth_client, admin, exchange_rate):
    response = auth_client.post(
        EXCHANGE_RATES_URL,
        {
            "moneda_origen": "CUP",
            "moneda_destino": "USD",
            "tasa": "0.005000",
            "fecha": "2026-08-02",
        },
        format="json",
    )

    assert response.status_code == 201


def test_create_rejects_non_positive_rate(auth_client, admin):
    response = auth_client.post(
        EXCHANGE_RATES_URL,
        {
            "moneda_origen": "CUP",
            "moneda_destino": "USD",
            "tasa": "0.000000",
            "fecha": "2026-08-10",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "tasa" in response.json()


def test_exchange_rates_are_append_only(auth_client, admin, exchange_rate):
    detail_url = f"{EXCHANGE_RATES_URL}{exchange_rate.pk}/"

    assert auth_client.patch(detail_url, {"tasa": "0.005000"}, format="json").status_code == 404
    assert auth_client.delete(detail_url).status_code == 404
