from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.accounts.managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    """Usuario del panel. Solo los superadmins acceden (RN-01)."""

    class TipoUsuario(models.TextChoices):
        ADMIN = "admin", _("Administrador")
        CLIENTE = "cliente", _("Cliente")

    email = models.EmailField(_("correo electrónico"), unique=True)
    nombre = models.CharField(_("nombre"), max_length=150, blank=True)
    tipo = models.CharField(
        _("tipo de usuario"),
        max_length=10,
        choices=TipoUsuario.choices,
        default=TipoUsuario.CLIENTE,
        db_index=True,
        help_text=_("Solo los administradores pueden iniciar sesión en el panel."),
    )
    is_staff = models.BooleanField(
        _("acceso al admin"),
        default=False,
        help_text=_("Indica si el usuario puede entrar al admin de Django."),
    )
    is_active = models.BooleanField(
        _("activo"),
        default=True,
        help_text=_("Desmárcalo en lugar de eliminar al usuario."),
    )
    date_joined = models.DateTimeField(_("fecha de alta"), default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["nombre"]

    class Meta:
        verbose_name = _("usuario")
        verbose_name_plural = _("usuarios")
        ordering = ["email"]

    def __str__(self) -> str:
        return self.email

    @property
    def nombre_completo(self) -> str:
        return self.nombre or self.email
