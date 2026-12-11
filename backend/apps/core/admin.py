from django.contrib import admin

from apps.core.models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("timestamp", "usuario", "accion", "entidad", "entidad_id")
    list_filter = ("accion", "entidad")
    search_fields = ("accion", "entidad", "entidad_id", "usuario__email")
    readonly_fields = (
        "usuario",
        "accion",
        "entidad",
        "entidad_id",
        "detalle",
        "timestamp",
    )

    def has_add_permission(self, request) -> bool:
        return False

    def has_change_permission(self, request, obj=None) -> bool:
        return False

    def has_delete_permission(self, request, obj=None) -> bool:
        return False
