"""Envío de correos transaccionales del módulo de usuarios."""

import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

logger = logging.getLogger(__name__)


class PasswordResetEmailError(Exception):
    """El correo de restablecimiento no pudo enviarse."""


def build_password_reset_url(user) -> str:
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    base = settings.FRONTEND_URL.rstrip("/")
    return f"{base}/restablecer-contrasena?uid={uid}&token={token}"


def send_password_reset_email(user) -> None:
    context = {
        "user": user,
        "reset_url": build_password_reset_url(user),
        "timeout_hours": max(1, settings.PASSWORD_RESET_TIMEOUT // 3600),
    }
    subject = "Restablece tu contraseña · Pedrocarr"
    message = render_to_string("accounts/emails/password_reset.txt", context)

    try:
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email])
    except Exception as exc:  # noqa: BLE001 - se traduce a un error de dominio
        logger.exception("No se pudo enviar el correo de restablecimiento a %s", user.email)
        raise PasswordResetEmailError from exc
