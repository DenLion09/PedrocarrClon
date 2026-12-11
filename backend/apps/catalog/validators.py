"""Validadores para las imágenes del catálogo.

No se usa ``ImageField`` para no depender de Pillow: se valida la extensión, el
tipo MIME, el tamaño y la firma binaria del archivo. Esto último evita aceptar
un ejecutable renombrado como ``.png``.
"""

from pathlib import Path

from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 2 * 1024 * 1024  # 2 MiB

IMAGE_SIGNATURES = {
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
}


def _has_valid_signature(file, extension: str) -> bool:
    """Comprueba los primeros bytes del archivo (cabecera real, no el nombre)."""

    try:
        file.seek(0)
        header = file.read(12)
        file.seek(0)
    except (AttributeError, OSError, ValueError):
        return False

    if extension == ".webp":
        return header[:4] == b"RIFF" and header[8:12] == b"WEBP"

    return any(header.startswith(signature) for signature in IMAGE_SIGNATURES[extension])


def validate_image_file(file) -> None:
    """Comprueba extensión, tipo MIME, tamaño y firma de una imagen subida."""

    extension = Path(file.name or "").suffix.lower()
    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValidationError(
            _("Formato no permitido. Usa una imagen JPG, PNG o WebP."),
            code="invalid_image_extension",
        )

    if file.size > MAX_IMAGE_SIZE:
        raise ValidationError(
            _("La imagen no puede superar los 2 MB."),
            code="image_too_large",
        )

    content_type = getattr(file, "content_type", None)
    if content_type and not str(content_type).startswith("image/"):
        raise ValidationError(
            _("El tipo de archivo no corresponde a una imagen."),
            code="invalid_image_content_type",
        )

    if not _has_valid_signature(file, extension):
        raise ValidationError(
            _("El contenido del archivo no es una imagen válida."),
            code="invalid_image_signature",
        )
