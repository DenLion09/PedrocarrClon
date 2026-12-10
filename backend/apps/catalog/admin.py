from django.contrib import admin

from apps.catalog.models import Destination


@admin.register(Destination)
class DestinationAdmin(admin.ModelAdmin):
    list_display = ("nombre", "provincia", "pais", "is_active", "updated_at")
    list_filter = ("is_active", "pais", "provincia")
    search_fields = ("nombre", "provincia", "pais")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("nombre",)
