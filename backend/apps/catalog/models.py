from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.db.models.functions import Lower
from django.utils.translation import gettext_lazy as _

from apps.catalog.validators import validate_image_file


class Destination(models.Model):
    """Destino del catálogo (RF-DES-01)."""

    nombre = models.CharField(_("nombre"), max_length=120)
    provincia = models.CharField(_("provincia"), max_length=100)
    descripcion = models.TextField(_("descripción"), blank=True)
    imagen = models.FileField(
        _("imagen"),
        upload_to="destinations/%Y/%m/",
        blank=True,
        validators=[validate_image_file],
        help_text=_("Imagen JPG, PNG o WebP de hasta 2 MB."),
    )
    is_active = models.BooleanField(
        _("activo"),
        default=True,
        db_index=True,
        help_text=_("Desmárcalo en lugar de eliminar el destino."),
    )
    created_at = models.DateTimeField(_("fecha de alta"), auto_now_add=True)
    updated_at = models.DateTimeField(_("última actualización"), auto_now=True)

    class Meta:
        verbose_name = _("destino")
        verbose_name_plural = _("destinos")
        ordering = ["nombre"]
        constraints = [
            models.UniqueConstraint(
                Lower("nombre"),
                name="destination_nombre_ci_unique",
                violation_error_message=_("Ya existe un destino con este nombre."),
            ),
        ]

    def __str__(self) -> str:
        return f"{self.nombre} ({self.provincia})"


class Route(models.Model):
    """Ruta entre dos destinos (RF-RUT-01)."""

    class TipoTransporte(models.TextChoices):
        OMNIBUS = "omnibus", _("Ómnibus")
        MINIBUS = "minibus", _("Minibús")
        AUTO = "auto", _("Auto")

    origen = models.ForeignKey(
        Destination,
        verbose_name=_("origen"),
        on_delete=models.PROTECT,
        related_name="routes_as_origin",
    )
    destino = models.ForeignKey(
        Destination,
        verbose_name=_("destino"),
        on_delete=models.PROTECT,
        related_name="routes_as_destination",
    )
    tipo_transporte = models.CharField(
        _("tipo de transporte"),
        max_length=20,
        choices=TipoTransporte.choices,
        default=TipoTransporte.OMNIBUS,
    )
    duracion_min = models.PositiveIntegerField(
        _("duración estimada (min)"),
        validators=[MinValueValidator(1)],
        help_text=_("Duración estimada del viaje en minutos."),
    )
    distancia_km = models.DecimalField(
        _("distancia (km)"),
        max_digits=7,
        decimal_places=1,
        validators=[MinValueValidator(Decimal("0.1"))],
    )
    is_active = models.BooleanField(
        _("activo"),
        default=True,
        db_index=True,
        help_text=_("Desmárcalo en lugar de eliminar la ruta."),
    )
    created_at = models.DateTimeField(_("fecha de alta"), auto_now_add=True)
    updated_at = models.DateTimeField(_("última actualización"), auto_now=True)

    class Meta:
        verbose_name = _("ruta")
        verbose_name_plural = _("rutas")
        ordering = ["origen__nombre", "destino__nombre"]
        constraints = [
            models.CheckConstraint(
                condition=~Q(origen=F("destino")),
                name="route_origen_destino_distintos",
                violation_error_message=_("El origen y el destino deben ser distintos."),
            ),
            models.UniqueConstraint(
                fields=["origen", "destino", "tipo_transporte"],
                name="route_origen_destino_transporte_unique",
                violation_error_message=_(
                    "Ya existe una ruta con ese origen, destino y tipo de transporte."
                ),
            ),
        ]

    def __str__(self) -> str:
        return f"{self.origen} → {self.destino} ({self.get_tipo_transporte_display()})"


class Rate(models.Model):
    """Tarifa por ruta, tipo de pasajero y moneda (RF-TAR-01)."""

    class Moneda(models.TextChoices):
        CUP = "CUP", _("Peso cubano (CUP)")
        USD = "USD", _("Dólar estadounidense (USD)")
        EUR = "EUR", _("Euro (EUR)")

    class TipoPasajero(models.TextChoices):
        ADULTO = "adulto", _("Adulto")
        NINO = "nino", _("Niño")
        CARGA_SIN_ACOMPANANTE = "carga_sin_acompanante", _("Carga sin acompañante")

    ruta = models.ForeignKey(
        Route,
        verbose_name=_("ruta"),
        on_delete=models.PROTECT,
        related_name="rates",
    )
    moneda = models.CharField(_("moneda"), max_length=3, choices=Moneda.choices)
    tipo_pasajero = models.CharField(
        _("tipo de tarifa"),
        max_length=30,
        choices=TipoPasajero.choices,
        db_index=True,
        help_text=_("Adulto, niño o carga sin acompañante."),
    )
    precio = models.DecimalField(
        _("precio"),
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        help_text=_("Precio por pasajero en la moneda indicada."),
    )
    vigente_desde = models.DateField(_("vigente desde"))
    vigente_hasta = models.DateField(
        _("vigente hasta"),
        null=True,
        blank=True,
        help_text=_("Déjalo vacío si la tarifa no tiene fecha de fin."),
    )
    is_active = models.BooleanField(
        _("activo"),
        default=True,
        db_index=True,
        help_text=_("Desmárcalo en lugar de eliminar la tarifa."),
    )
    created_at = models.DateTimeField(_("fecha de alta"), auto_now_add=True)
    updated_at = models.DateTimeField(_("última actualización"), auto_now=True)

    class Meta:
        verbose_name = _("tarifa")
        verbose_name_plural = _("tarifas")
        ordering = [
            "ruta__origen__nombre",
            "ruta__destino__nombre",
            "tipo_pasajero",
            "-vigente_desde",
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(vigente_hasta__isnull=True) | Q(vigente_hasta__gte=F("vigente_desde")),
                name="rate_vigencia_valida",
                violation_error_message=_(
                    "La fecha de fin de vigencia no puede ser anterior a la de inicio."
                ),
            ),
        ]
        indexes = [
            models.Index(fields=["ruta", "tipo_pasajero", "moneda", "vigente_desde"]),
        ]

    def __str__(self) -> str:
        return f"{self.ruta} · {self.get_tipo_pasajero_display()} · {self.precio} {self.moneda}"


class ExchangeRate(models.Model):
    """Tasa de cambio entre dos monedas para una fecha (RF-TAR-03)."""

    class Moneda(models.TextChoices):
        CUP = "CUP", _("Peso cubano (CUP)")
        USD = "USD", _("Dólar estadounidense (USD)")
        EUR = "EUR", _("Euro (EUR)")

    moneda_origen = models.CharField(_("moneda origen"), max_length=3, choices=Moneda.choices)
    moneda_destino = models.CharField(_("moneda destino"), max_length=3, choices=Moneda.choices)
    tasa = models.DecimalField(
        _("tasa"),
        max_digits=14,
        decimal_places=6,
        validators=[MinValueValidator(Decimal("0.000001"))],
        help_text=_("Unidades de moneda destino por una unidad de moneda origen."),
    )
    fecha = models.DateField(_("fecha"), db_index=True)
    created_at = models.DateTimeField(_("fecha de alta"), auto_now_add=True)

    class Meta:
        verbose_name = _("tasa de cambio")
        verbose_name_plural = _("tasas de cambio")
        ordering = ["-fecha", "moneda_origen", "moneda_destino"]
        constraints = [
            models.CheckConstraint(
                condition=~Q(moneda_origen=F("moneda_destino")),
                name="exchange_rate_monedas_distintas",
                violation_error_message=_("Las monedas de origen y destino deben ser distintas."),
            ),
            models.UniqueConstraint(
                fields=["moneda_origen", "moneda_destino", "fecha"],
                name="exchange_rate_par_fecha_unique",
                violation_error_message=_(
                    "Ya existe una tasa para ese par de monedas en esa fecha."
                ),
            ),
        ]

    def __str__(self) -> str:
        return f"{self.moneda_origen}→{self.moneda_destino}: {self.tasa} ({self.fecha})"
