from rest_framework.routers import DefaultRouter

from apps.catalog.views import DestinationViewSet, ExchangeRateViewSet, RateViewSet, RouteViewSet

app_name = "catalog"

router = DefaultRouter()
router.register("destinations", DestinationViewSet, basename="destination")
router.register("routes", RouteViewSet, basename="route")
router.register("rates", RateViewSet, basename="rate")
router.register("exchange-rates", ExchangeRateViewSet, basename="exchange-rate")

urlpatterns = [
    *router.urls,
]
