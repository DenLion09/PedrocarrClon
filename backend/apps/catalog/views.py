"""Vistas del catálogo."""

from django.db.models.deletion import ProtectedError
from rest_framework import filters, viewsets
from rest_framework.exceptions import ValidationError

from apps.accounts.permissions import IsSuperUser
from apps.catalog.models import Destination
from apps.catalog.serializers import DestinationSerializer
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
    search_fields = ["nombre", "provincia", "pais"]
    ordering_fields = ["nombre", "provincia", "pais", "is_active", "created_at"]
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
                "pais": destination.pais,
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
