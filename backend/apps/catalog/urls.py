from rest_framework.routers import DefaultRouter

from apps.catalog.views import DestinationViewSet

app_name = "catalog"

router = DefaultRouter()
router.register("destinations", DestinationViewSet, basename="destination")

urlpatterns = [
    *router.urls,
]
