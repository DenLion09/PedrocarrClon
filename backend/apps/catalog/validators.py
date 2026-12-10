"""Validadores para las imágenes del catálogo.

No se usa ``ImageField`` para no depender de Pillow: se valida la extensión y
el tamaño del archivo, suficiente para un panel interno de superadmins.
"""

from pathlib import Path

from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 2 * 1024 * 1024  # 2 MiB


def validate_image_file(file) -> None:
    """Comprueba extensión y tamaño de una imagen subida."""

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
