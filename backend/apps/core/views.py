from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthView(APIView):
    """Endpoint público de salud para monitoreo y smoke tests."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "pedrocarr-api",
                "time": timezone.localtime().isoformat(),
            }
        )
