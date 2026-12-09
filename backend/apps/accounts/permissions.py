from rest_framework.permissions import BasePermission

from apps.accounts.models import User


class IsSuperUser(BasePermission):
    """Solo administradores activos acceden al panel (RN-01, RNF-02)."""

    message = "Solo los administradores pueden acceder."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_superuser
            and user.tipo == User.TipoUsuario.ADMIN
        )
