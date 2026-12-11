from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class AuditLog(models.Model):
    """Registro de acciones críticas del panel (RNF-04)."""

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=_("usuario"),
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    accion = models.CharField(_("acción"), max_length=100)
    entidad = models.CharField(_("entidad"), max_length=100)
    entidad_id = models.CharField(_("ID de la entidad"), max_length=64, blank=True)
    detalle = models.JSONField(_("detalle"), default=dict, blank=True)
    timestamp = models.DateTimeField(_("fecha"), auto_now_add=True, db_index=True)

    class Meta:
        verbose_name = _("registro de auditoría")
        verbose_name_plural = _("registros de auditoría")
        ordering = ["-timestamp"]
        indexes = [
            models.Index(fields=["entidad", "entidad_id"]),
        ]

    def __str__(self) -> str:
        return f"{self.accion} · {self.entidad}:{self.entidad_id}"
