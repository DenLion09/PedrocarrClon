"""Lógica de negocio del catálogo: vigencia de tarifas y conversión de moneda.

El cálculo vive en el backend (RN-03, RN-07); ni la API ni el frontend lo
duplican. Todos los importes se manejan como ``Decimal``.
"""

from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Q
from rest_framework.exceptions import ValidationError

from apps.catalog.models import ExchangeRate, Rate, Route

MONEY_QUANT = Decimal("0.01")


def rate_for(
    *,
    ruta: Route,
    tipo_pasajero: str,
    moneda: str,
    fecha: date,
) -> Rate | None:
    """Devuelve la tarifa activa vigente para la fecha indicada (RN-04)."""

    return (
        Rate.objects.filter(
            ruta=ruta,
            tipo_pasajero=tipo_pasajero,
            moneda=moneda,
            is_active=True,
            vigente_desde__lte=fecha,
        )
        .filter(Q(vigente_hasta__isnull=True) | Q(vigente_hasta__gte=fecha))
        .order_by("-vigente_desde", "-pk")
        .first()
    )


def exchange_rate_for(
    *,
    moneda_origen: str,
    moneda_destino: str,
    fecha: date,
) -> ExchangeRate | None:
    """Tasa más reciente no posterior a ``fecha`` (RN-03)."""

    return (
        ExchangeRate.objects.filter(
            moneda_origen=moneda_origen,
            moneda_destino=moneda_destino,
            fecha__lte=fecha,
        )
        .order_by("-fecha", "-pk")
        .first()
    )


def convert_amount(
    *,
    monto: Decimal,
    moneda_origen: str,
    moneda_destino: str,
    fecha: date,
) -> tuple[Decimal, Decimal]:
    """Convierte ``monto`` y devuelve ``(total, tasa)`` redondeado a centavos."""

    if moneda_origen == moneda_destino:
        return monto.quantize(MONEY_QUANT, rounding=ROUND_HALF_UP), Decimal("1")

    exchange = exchange_rate_for(
        moneda_origen=moneda_origen,
        moneda_destino=moneda_destino,
        fecha=fecha,
    )
    if exchange is None:
        raise ValidationError(
            {
                "moneda_equivalente": (
                    f"No hay tasa de cambio de {moneda_origen} a {moneda_destino} "
                    f"vigente al {fecha:%d/%m/%Y}."
                )
            }
        )

    total = (monto * exchange.tasa).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
    return total, exchange.tasa


def quote_total(
    *,
    ruta: Route,
    fecha_viaje: date,
    moneda: str,
    adultos: int,
    ninos: int,
    bultos: int = 0,
    moneda_equivalente: str | None = None,
) -> dict:
    """Calcula el total de una reserva según tarifas vigentes (RF-TAR-02).

    ``bultos`` son las cargas sin acompañante y se cobran a la tarifa unitaria
    de ese tipo.
    """

    cantidades = {
        Rate.TipoPasajero.ADULTO: adultos,
        Rate.TipoPasajero.NINO: ninos,
        Rate.TipoPasajero.CARGA_SIN_ACOMPANANTE: bultos,
    }

    lineas = []
    total = Decimal("0.00")
    for tipo_pasajero, cantidad in cantidades.items():
        if cantidad <= 0:
            continue

        tarifa = rate_for(
            ruta=ruta,
            tipo_pasajero=tipo_pasajero,
            moneda=moneda,
            fecha=fecha_viaje,
        )
        if tarifa is None:
            etiqueta = Rate.TipoPasajero(tipo_pasajero).label.lower()
            raise ValidationError(
                {
                    "detail": (
                        f"No hay tarifa vigente de {etiqueta} en {moneda} "
                        f"para la ruta el {fecha_viaje:%d/%m/%Y}."
                    )
                }
            )

        subtotal = (tarifa.precio * cantidad).quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
        total += subtotal
        lineas.append(
            {
                "tipo_pasajero": tipo_pasajero,
                "cantidad": cantidad,
                "precio_unitario": f"{tarifa.precio:.2f}",
                "subtotal": f"{subtotal:.2f}",
                "tarifa_id": tarifa.pk,
            }
        )

    equivalente = None
    if moneda_equivalente and moneda_equivalente != moneda:
        convertido, tasa = convert_amount(
            monto=total,
            moneda_origen=moneda,
            moneda_destino=moneda_equivalente,
            fecha=fecha_viaje,
        )
        equivalente = {
            "moneda": moneda_equivalente,
            "tasa": f"{tasa:.6f}",
            "total": f"{convertido:.2f}",
        }

    return {
        "ruta": ruta.pk,
        "fecha_viaje": fecha_viaje.isoformat(),
        "moneda": moneda,
        "lineas": lineas,
        "total": f"{total:.2f}",
        "equivalente": equivalente,
    }
