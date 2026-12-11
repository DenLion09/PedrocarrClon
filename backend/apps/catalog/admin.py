from django.contrib import admin

from apps.catalog.models import Destination, ExchangeRate, Rate, Route


@admin.register(Destination)
class DestinationAdmin(admin.ModelAdmin):
    list_display = ("nombre", "provincia", "is_active", "updated_at")
    list_filter = ("is_active", "provincia")
    search_fields = ("nombre", "provincia")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("nombre",)


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ("origen", "destino", "tipo_transporte", "duracion_min", "is_active")
    list_filter = ("tipo_transporte", "is_active", "origen__provincia", "destino__provincia")
    search_fields = ("origen__nombre", "destino__nombre")
    autocomplete_fields = ("origen", "destino")
    readonly_fields = ("created_at", "updated_at")
    ordering = ("origen__nombre", "destino__nombre")


@admin.register(Rate)
class RateAdmin(admin.ModelAdmin):
    list_display = (
        "ruta",
        "tipo_pasajero",
        "moneda",
        "precio",
        "vigente_desde",
        "vigente_hasta",
        "is_active",
    )
    list_filter = ("moneda", "tipo_pasajero", "is_active")
    search_fields = ("ruta__origen__nombre", "ruta__destino__nombre")
    autocomplete_fields = ("ruta",)
    readonly_fields = ("created_at", "updated_at")
    ordering = ("-vigente_desde",)


@admin.register(ExchangeRate)
class ExchangeRateAdmin(admin.ModelAdmin):
    list_display = ("moneda_origen", "moneda_destino", "tasa", "fecha", "created_at")
    list_filter = ("moneda_origen", "moneda_destino", "fecha")
    search_fields = ("moneda_origen", "moneda_destino")
    readonly_fields = ("created_at",)
    ordering = ("-fecha",)
