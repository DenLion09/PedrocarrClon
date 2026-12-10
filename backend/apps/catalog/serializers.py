"""Serializers del catálogo."""

from rest_framework import serializers

from apps.catalog.models import Destination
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
            "pais",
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

    def validate_pais(self, value: str) -> str:
        value = " ".join(value.split())
        return value or "Cuba"

    def validate_descripcion(self, value: str) -> str:
        return value.strip()

    def validate(self, attrs):
        # ``imagen: null`` limpia la imagen sin intentar guardar NULL en la BD.
        if "imagen" in attrs and attrs["imagen"] is None:
            attrs["imagen"] = ""
        return attrs
