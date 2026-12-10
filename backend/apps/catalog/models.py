from django.db import models
from django.db.models.functions import Lower
from django.utils.translation import gettext_lazy as _

from apps.catalog.validators import validate_image_file


class Destination(models.Model):
    """Destino del catálogo (RF-DES-01)."""

    nombre = models.CharField(_("nombre"), max_length=120)
    provincia = models.CharField(_("provincia"), max_length=100)
    pais = models.CharField(_("país"), max_length=100, default="Cuba")
    descripcion = models.TextField(_("descripción"), blank=True)
    imagen = models.FileField(
        _("imagen"),
        upload_to="destinations/%Y/%m/",
        blank=True,
        validators=[validate_image_file],
        help_text=_("Imagen JPG, PNG o WebP de hasta 2 MB."),
    )
    is_active = models.BooleanField(
        _("activo"),
        default=True,
        db_index=True,
        help_text=_("Desmárcalo en lugar de eliminar el destino."),
    )
    created_at = models.DateTimeField(_("fecha de alta"), auto_now_add=True)
    updated_at = models.DateTimeField(_("última actualización"), auto_now=True)

    class Meta:
        verbose_name = _("destino")
        verbose_name_plural = _("destinos")
        ordering = ["nombre"]
        constraints = [
            models.UniqueConstraint(
                Lower("nombre"),
                name="destination_nombre_ci_unique",
                violation_error_message=_("Ya existe un destino con este nombre."),
            ),
        ]

    def __str__(self) -> str:
        return f"{self.nombre} ({self.provincia})"
