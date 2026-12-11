"""Vistas del catálogo."""

from django.db import models
from django.db.models.deletion import ProtectedError
from django.utils.dateparse import parse_date
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from apps.accounts.permissions import IsSuperUser
from apps.catalog.models import Destination, ExchangeRate, Rate, Route
from apps.catalog.serializers import (
    DestinationSerializer,
    ExchangeRateSerializer,
    RateQuoteSerializer,
    RateSerializer,
    RouteSerializer,
)
from apps.catalog.services import quote_total
from apps.core.audit import log_action


class DestinationViewSet(viewsets.ModelViewSet):
    """CRUD de destinos del catálogo (RF-DES-01, RF-DES-03).

    El borrado físico solo se permite si el destino no está referenciado. En
    cuanto existan reservas, la FK protegida hará que se deba desactivar
    (RN-05).
    """

    permission_classes = [IsSuperUser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    queryset = Destination.objects.all()
    serializer_class = DestinationSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["nombre", "provincia"]
    ordering_fields = ["nombre", "provincia", "is_active", "created_at"]
    ordering = ["nombre"]

    def get_queryset(self):
        queryset = super().get_queryset()

        is_active = self.request.query_params.get("is_active")
        if is_active is not None and is_active.lower() in {"true", "false", "1", "0"}:
            queryset = queryset.filter(is_active=is_active.lower() in {"true", "1"})

        provincia = self.request.query_params.get("provincia")
        if provincia:
            queryset = queryset.filter(provincia__iexact=provincia.strip())

        return queryset

    def perform_create(self, serializer):
        destination = serializer.save()
        log_action(
            usuario=self.request.user,
            accion="destination.create",
            entidad="Destination",
            entidad_id=destination.pk,
            detalle={
                "nombre": destination.nombre,
                "provincia": destination.provincia,
                "is_active": destination.is_active,
            },
        )

    def perform_update(self, serializer):
        instance = serializer.instance
        was_active = instance.is_active
        destination = serializer.save()
        deactivated = was_active and not destination.is_active

        log_action(
            usuario=self.request.user,
            accion="destination.deactivate" if deactivated else "destination.update",
            entidad="Destination",
            entidad_id=destination.pk,
            detalle={
                "campos": sorted(serializer.validated_data.keys()),
                "nombre": destination.nombre,
                "provincia": destination.provincia,
                "is_active": destination.is_active,
            },
        )

    def perform_destroy(self, instance):
        entidad_id = instance.pk
        detalle = {"nombre": instance.nombre, "provincia": instance.provincia}
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {
                    "detail": (
                        "El destino tiene rutas o reservas asociadas. "
                        "Desactívalo en lugar de eliminarlo."
                    )
                }
            ) from exc

        log_action(
            usuario=self.request.user,
            accion="destination.delete",
            entidad="Destination",
            entidad_id=entidad_id,
            detalle=detalle,
        )


class RouteViewSet(viewsets.ModelViewSet):
    """CRUD de rutas del catálogo (RF-RUT-01, RF-RUT-02, RF-RUT-03).

    Una ruta con tarifas o reservas asociadas no se elimina: se desactiva
    (RN-05).
    """

    permission_classes = [IsSuperUser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    queryset = Route.objects.select_related("origen", "destino")
    serializer_class = RouteSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["origen__nombre", "destino__nombre", "origen__provincia", "destino__provincia"]
    ordering_fields = [
        "origen__nombre",
        "destino__nombre",
        "tipo_transporte",
        "duracion_min",
        "distancia_km",
        "is_active",
        "created_at",
    ]
    ordering = ["origen__nombre", "destino__nombre"]

    def get_queryset(self):
        queryset = super().get_queryset()

        is_active = self.request.query_params.get("is_active")
        if is_active is not None and is_active.lower() in {"true", "false", "1", "0"}:
            queryset = queryset.filter(is_active=is_active.lower() in {"true", "1"})

        for param in ("origen", "destino"):
            value = self.request.query_params.get(param)
            if value:
                queryset = queryset.filter(**{f"{param}_id": value})

        tipo_transporte = self.request.query_params.get("tipo_transporte")
        if tipo_transporte:
            queryset = queryset.filter(tipo_transporte=tipo_transporte)

        return queryset

    def perform_create(self, serializer):
        route = serializer.save()
        log_action(
            usuario=self.request.user,
            accion="route.create",
            entidad="Route",
            entidad_id=route.pk,
            detalle={
                "origen": route.origen.nombre,
                "destino": route.destino.nombre,
                "tipo_transporte": route.tipo_transporte,
                "is_active": route.is_active,
            },
        )

    def perform_update(self, serializer):
        instance = serializer.instance
        was_active = instance.is_active
        route = serializer.save()
        deactivated = was_active and not route.is_active

        log_action(
            usuario=self.request.user,
            accion="route.deactivate" if deactivated else "route.update",
            entidad="Route",
            entidad_id=route.pk,
            detalle={
                "campos": sorted(serializer.validated_data.keys()),
                "origen": route.origen.nombre,
                "destino": route.destino.nombre,
                "tipo_transporte": route.tipo_transporte,
                "is_active": route.is_active,
            },
        )

    def perform_destroy(self, instance):
        entidad_id = instance.pk
        detalle = {
            "origen": instance.origen.nombre,
            "destino": instance.destino.nombre,
            "tipo_transporte": instance.tipo_transporte,
        }
        try:
            instance.delete()
        except ProtectedError as exc:
            raise ValidationError(
                {
                    "detail": (
                        "La ruta tiene tarifas o reservas asociadas. "
                        "Desactívala en lugar de eliminarla."
                    )
                }
            ) from exc

        log_action(
            usuario=self.request.user,
            accion="route.delete",
            entidad="Route",
            entidad_id=entidad_id,
            detalle=detalle,
        )


class RateViewSet(viewsets.ModelViewSet):
    """CRUD de tarifas y cálculo del total de una reserva (RF-TAR-01/02)."""

    permission_classes = [IsSuperUser]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]
    queryset = Rate.objects.select_related("ruta__origen", "ruta__destino")
    serializer_class = RateSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["ruta__origen__nombre", "ruta__destino__nombre"]
    ordering_fields = [
        "precio",
        "vigente_desde",
        "vigente_hasta",
        "tipo_pasajero",
        "moneda",
        "is_active",
        "created_at",
    ]
    ordering = ["-vigente_desde", "ruta__origen__nombre", "ruta__destino__nombre"]

    def get_queryset(self):
        queryset = super().get_queryset()

        is_active = self.request.query_params.get("is_active")
        if is_active is not None and is_active.lower() in {"true", "false", "1", "0"}:
            queryset = queryset.filter(is_active=is_active.lower() in {"true", "1"})

        ruta = self.request.query_params.get("ruta")
        if ruta:
            queryset = queryset.filter(ruta_id=ruta)

        moneda = self.request.query_params.get("moneda")
        if moneda:
            queryset = queryset.filter(moneda=moneda.upper())

        tipo_pasajero = self.request.query_params.get("tipo_pasajero")
        if tipo_pasajero:
            queryset = queryset.filter(tipo_pasajero=tipo_pasajero)

        # ``vigente`` filtra las tarifas cuya vigencia cubre una fecha.
        vigente = self.request.query_params.get("vigente")
        if vigente:
            try:
                fecha = parse_date(vigente)
            except ValueError:
                fecha = None
            if fecha is None:
                raise ValidationError({"vigente": "Usa una fecha válida en formato AAAA-MM-DD."})
            queryset = queryset.filter(is_active=True, vigente_desde__lte=fecha).filter(
                models.Q(vigente_hasta__isnull=True) | models.Q(vigente_hasta__gte=fecha)
            )

        return queryset

    def perform_create(self, serializer):
        rate = serializer.save()
        log_action(
            usuario=self.request.user,
            accion="rate.create",
            entidad="Rate",
            entidad_id=rate.pk,
            detalle={
                "ruta": rate.ruta_id,
                "moneda": rate.moneda,
                "tipo_pasajero": rate.tipo_pasajero,
                "precio": str(rate.precio),
                "vigente_desde": rate.vigente_desde.isoformat(),
                "vigente_hasta": rate.vigente_hasta.isoformat() if rate.vigente_hasta else None,
                "is_active": rate.is_active,
            },
        )

    def perform_update(self, serializer):
        instance = serializer.instance
        was_active = instance.is_active
        rate = serializer.save()
        deactivated = was_active and not rate.is_active

        log_action(
            usuario=self.request.user,
            accion="rate.deactivate" if deactivated else "rate.update",
            entidad="Rate",
            entidad_id=rate.pk,
            detalle={
                "campos": sorted(serializer.validated_data.keys()),
                "ruta": rate.ruta_id,
                "moneda": rate.moneda,
                "tipo_pasajero": rate.tipo_pasajero,
                "precio": str(rate.precio),
                "is_active": rate.is_active,
            },
        )

    def perform_destroy(self, instance):
        entidad_id = instance.pk
        detalle = {
            "ruta": instance.ruta_id,
            "moneda": instance.moneda,
            "tipo_pasajero": instance.tipo_pasajero,
            "precio": str(instance.precio),
        }
        instance.delete()
        log_action(
            usuario=self.request.user,
            accion="rate.delete",
            entidad="Rate",
            entidad_id=entidad_id,
            detalle=detalle,
        )

    @action(detail=False, methods=["post"], url_path="quote")
    def quote(self, request):
        """Calcula total y equivalente según tarifas vigentes (RF-TAR-02/04)."""

        serializer = RateQuoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        resultado = quote_total(
            ruta=data["ruta"],
            fecha_viaje=data["fecha_viaje"],
            moneda=data["moneda"],
            adultos=data["adultos"],
            ninos=data["ninos"],
            bultos=data["bultos"],
            moneda_equivalente=data.get("moneda_equivalente"),
        )
        return Response(resultado, status=status.HTTP_200_OK)


class ExchangeRateViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """Consulta y alta de tasas de cambio (RF-TAR-03).

    El SRS solo expone ``GET/POST``: las tasas son un histórico que no se
    edita, se corrige añadiendo una nueva fecha.
    """

    permission_classes = [IsSuperUser]
    queryset = ExchangeRate.objects.all()
    serializer_class = ExchangeRateSerializer
    filter_backends = [filters.OrderingFilter]
    ordering_fields = ["fecha", "moneda_origen", "moneda_destino", "tasa", "created_at"]
    ordering = ["-fecha"]

    def get_queryset(self):
        queryset = super().get_queryset()

        moneda_origen = self.request.query_params.get("moneda_origen")
        if moneda_origen:
            queryset = queryset.filter(moneda_origen=moneda_origen.upper())

        moneda_destino = self.request.query_params.get("moneda_destino")
        if moneda_destino:
            queryset = queryset.filter(moneda_destino=moneda_destino.upper())

        fecha = self.request.query_params.get("fecha")
        if fecha:
            try:
                parsed = parse_date(fecha)
            except ValueError:
                parsed = None
            if parsed is None:
                raise ValidationError({"fecha": "Usa una fecha válida en formato AAAA-MM-DD."})
            queryset = queryset.filter(fecha=parsed)

        return queryset

    def perform_create(self, serializer):
        exchange_rate = serializer.save()
        log_action(
            usuario=self.request.user,
            accion="exchange_rate.create",
            entidad="ExchangeRate",
            entidad_id=exchange_rate.pk,
            detalle={
                "moneda_origen": exchange_rate.moneda_origen,
                "moneda_destino": exchange_rate.moneda_destino,
                "tasa": str(exchange_rate.tasa),
                "fecha": exchange_rate.fecha.isoformat(),
            },
        )
