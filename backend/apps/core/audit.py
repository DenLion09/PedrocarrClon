"""Utilidades para registrar acciones críticas sin acoplar los modelos."""

from typing import Any

from apps.core.models import AuditLog


def log_action(
    *,
    accion: str,
    entidad: str,
    usuario=None,
    entidad_id: str | int = "",
    detalle: dict[str, Any] | None = None,
) -> AuditLog:
    """Crea un registro de auditoría.

    ``detalle`` nunca debe contener contraseñas ni tokens: solo metadatos
    relevantes para reconstruir la acción.
    """

    return AuditLog.objects.create(
        usuario=usuario if getattr(usuario, "pk", None) else None,
        accion=accion,
        entidad=entidad,
        entidad_id=str(entidad_id),
        detalle=detalle or {},
    )
