from rest_framework.permissions import BasePermission


class IsSuperUser(BasePermission):
    """Solo superadmins activos acceden al panel (RN-01, RNF-02)."""

    message = "Solo los superadmins pueden acceder."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.is_superuser)
