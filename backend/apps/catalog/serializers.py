"""Serializers del catálogo."""

from django.db import models
from rest_framework import serializers

from apps.catalog.models import Destination, ExchangeRate, Rate, Route
from apps.catalog.validators import validate_image_file


class DestinationSerializer(serializers.ModelSerializer):
    """Destino del catálogo con validación de nombre único."""

    imagen = serializers.FileField(
        required=False,
        allow_null=True,
        validators=[validate_image_file],
    )

    class Meta:
        model = Destination
        fields = (
            "id",
            "nombre",
            "provincia",
            "descripcion",
            "imagen",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_nombre(self, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise serializers.ValidationError("El nombre es obligatorio.")

        queryset = Destination.objects.filter(nombre__iexact=value)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("Ya existe un destino con este nombre.")
        return value

    def validate_provincia(self, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise serializers.ValidationError("La provincia es obligatoria.")
        return value

    def validate_descripcion(self, value: str) -> str:
        return value.strip()

    def validate(self, attrs):
        # ``imagen: null`` limpia la imagen sin intentar guardar NULL en la BD.
        if "imagen" in attrs and attrs["imagen"] is None:
            attrs["imagen"] = ""
        return attrs


class DestinationSummarySerializer(serializers.ModelSerializer):
    """Datos mínimos de un destino para anidar en rutas."""

    class Meta:
        model = Destination
        fields = ("id", "nombre", "provincia")
        read_only_fields = fields


class RouteSummarySerializer(serializers.ModelSerializer):
    """Datos mínimos de una ruta para anidar en tarifas."""

    origen = DestinationSummarySerializer(read_only=True)
    destino = DestinationSummarySerializer(read_only=True)
    tipo_transporte_display = serializers.CharField(
        source="get_tipo_transporte_display", read_only=True
    )

    class Meta:
        model = Route
        fields = ("id", "origen", "destino", "tipo_transporte", "tipo_transporte_display")
        read_only_fields = fields


class RouteSerializer(serializers.ModelSerializer):
    """Ruta con validación de origen/destino distintos y sin duplicados."""

    origen_detalle = DestinationSummarySerializer(source="origen", read_only=True)
    destino_detalle = DestinationSummarySerializer(source="destino", read_only=True)
    tipo_transporte_display = serializers.CharField(
        source="get_tipo_transporte_display", read_only=True
    )

    class Meta:
        model = Route
        fields = (
            "id",
            "origen",
            "destino",
            "origen_detalle",
            "destino_detalle",
            "tipo_transporte",
            "tipo_transporte_display",
            "duracion_min",
            "distancia_km",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        origen = attrs.get("origen", getattr(self.instance, "origen", None))
        destino = attrs.get("destino", getattr(self.instance, "destino", None))

        if origen and destino and origen.pk == destino.pk:
            raise serializers.ValidationError(
                {"destino": "El origen y el destino deben ser distintos."}
            )

        return attrs


class RateSerializer(serializers.ModelSerializer):
    """Tarifa por ruta, tipo de pasajero y moneda (RF-TAR-01, RF-TAR-05)."""

    ruta_detalle = RouteSummarySerializer(source="ruta", read_only=True)
    tipo_pasajero_display = serializers.CharField(
        source="get_tipo_pasajero_display", read_only=True
    )

    class Meta:
        model = Rate
        fields = (
            "id",
            "ruta",
            "ruta_detalle",
            "moneda",
            "tipo_pasajero",
            "tipo_pasajero_display",
            "precio",
            "vigente_desde",
            "vigente_hasta",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        ruta = attrs.get("ruta", getattr(self.instance, "ruta", None))
        tipo_pasajero = attrs.get("tipo_pasajero", getattr(self.instance, "tipo_pasajero", None))
        moneda = attrs.get("moneda", getattr(self.instance, "moneda", None))
        vigente_desde = attrs.get("vigente_desde", getattr(self.instance, "vigente_desde", None))
        vigente_hasta = attrs.get("vigente_hasta", getattr(self.instance, "vigente_hasta", None))
        is_active = attrs.get("is_active", getattr(self.instance, "is_active", True))

        if vigente_desde and vigente_hasta and vigente_hasta < vigente_desde:
            raise serializers.ValidationError(
                {"vigente_hasta": "La fecha de fin no puede ser anterior a la de inicio."}
            )

        if not (ruta and tipo_pasajero and moneda and vigente_desde and is_active):
            return attrs

        # Dos vigencias se solapan si cada una empieza antes de que la otra
        # termine; una fecha de fin vacía equivale a vigencia indefinida.
        queryset = Rate.objects.filter(
            ruta=ruta,
            tipo_pasajero=tipo_pasajero,
            moneda=moneda,
            is_active=True,
        )
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)

        queryset = queryset.filter(
            models.Q(vigente_hasta__isnull=True) | models.Q(vigente_hasta__gte=vigente_desde)
        )
        if vigente_hasta is not None:
            queryset = queryset.filter(vigente_desde__lte=vigente_hasta)

        if queryset.exists():
            raise serializers.ValidationError(
                {
                    "vigente_desde": (
                        "Ya existe una tarifa activa para esta ruta, tipo de pasajero "
                        "y moneda con una vigencia que se solapa."
                    )
                }
            )

        return attrs


class ExchangeRateSerializer(serializers.ModelSerializer):
    """Tasa de cambio configurable entre dos monedas (RF-TAR-03)."""

    class Meta:
        model = ExchangeRate
        fields = (
            "id",
            "moneda_origen",
            "moneda_destino",
            "tasa",
            "fecha",
            "created_at",
        )
        read_only_fields = ("id", "created_at")

    def validate(self, attrs):
        moneda_origen = attrs.get("moneda_origen", getattr(self.instance, "moneda_origen", None))
        moneda_destino = attrs.get("moneda_destino", getattr(self.instance, "moneda_destino", None))

        if moneda_origen and moneda_destino and moneda_origen == moneda_destino:
            raise serializers.ValidationError(
                {"moneda_destino": "Las monedas de origen y destino deben ser distintas."}
            )

        return attrs


class RateQuoteSerializer(serializers.Serializer):
    """Entrada del cálculo de total según tarifas vigentes (RF-TAR-02)."""

    ruta = serializers.PrimaryKeyRelatedField(queryset=Route.objects.filter(is_active=True))
    fecha_viaje = serializers.DateField()
    moneda = serializers.ChoiceField(choices=Rate.Moneda.choices)
    adultos = serializers.IntegerField(min_value=0, default=1)
    ninos = serializers.IntegerField(min_value=0, default=0)
    bultos = serializers.IntegerField(min_value=0, default=0)
    moneda_equivalente = serializers.ChoiceField(
        choices=Rate.Moneda.choices,
        required=False,
        allow_null=True,
    )

    def validate(self, attrs):
        if attrs["adultos"] + attrs["ninos"] + attrs["bultos"] <= 0:
            raise serializers.ValidationError(
                {"detail": "Debe indicar al menos un pasajero o bulto de carga."}
            )
        return attrs
