"""Vistas de autenticación y gestión de usuarios superadmin."""

from django.contrib.auth import login, logout
from django.db import transaction
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.emails import PasswordResetEmailError, send_password_reset_email
from apps.accounts.models import User
from apps.accounts.permissions import IsSuperUser
from apps.accounts.serializers import (
    InvalidCredentials,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    UserCreateSerializer,
    UserSerializer,
    UserUpdateSerializer,
)
from apps.core.audit import log_action


class PasswordResetEmailFailure(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "No se pudo enviar el correo de restablecimiento. Inténtalo más tarde."
    default_code = "password_reset_email_failed"


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    """Fija la cookie ``csrftoken`` que la SPA reenviará en las mutaciones."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        try:
            serializer.is_valid(raise_exception=True)
        except (InvalidCredentials, PermissionDenied):
            # Auditoría de intentos fallidos: nunca se guarda la contraseña.
            log_action(
                accion="auth.login_failed",
                entidad="User",
                detalle={"email": str(request.data.get("email", ""))[:254].lower()},
            )
            raise

        user = serializer.validated_data["user"]

        login(request, user)
        log_action(
            usuario=user,
            accion="auth.login",
            entidad="User",
            entidad_id=user.pk,
        )
        return Response(UserSerializer(user).data)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        log_action(
            usuario=user,
            accion="auth.logout",
            entidad="User",
            entidad_id=user.pk,
        )
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsSuperUser]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class PasswordResetRequestView(APIView):
    """Solicitud pública de restablecimiento (RF-USR-03).

    Responde siempre lo mismo para no revelar si el correo existe.
    """

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        user = User.objects.filter(
            email__iexact=email,
            is_active=True,
        ).first()
        if user is not None:
            try:
                send_password_reset_email(user)
            except PasswordResetEmailError as exc:
                raise PasswordResetEmailFailure() from exc
            log_action(
                accion="auth.password_reset_requested",
                entidad="User",
                entidad_id=user.pk,
                detalle={"origen": "self-service"},
            )

        return Response(
            {"detail": "Si el correo pertenece a una cuenta, recibirás instrucciones."},
            status=status.HTTP_202_ACCEPTED,
        )


class PasswordResetConfirmView(APIView):
    """Confirma el token y fija la nueva contraseña."""

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        log_action(
            usuario=user,
            accion="auth.password_reset_completed",
            entidad="User",
            entidad_id=user.pk,
        )
        return Response(
            {"detail": "La contraseña se actualizó correctamente."},
            status=status.HTTP_200_OK,
        )


class UserViewSet(viewsets.ModelViewSet):
    """CRUD de usuarios (administradores y clientes), sin borrado físico."""

    permission_classes = [IsSuperUser]
    http_method_names = ["get", "post", "patch", "head", "options"]
    queryset = User.objects.all().order_by("email")
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["email", "nombre"]
    ordering_fields = ["email", "nombre", "date_joined", "last_login"]
    ordering = ["email"]

    def get_serializer_class(self):
        if self.action == "create":
            return UserCreateSerializer
        if self.action in {"update", "partial_update"}:
            return UserUpdateSerializer
        return UserSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        is_active = self.request.query_params.get("is_active")
        if is_active is not None and is_active.lower() in {"true", "false", "1", "0"}:
            queryset = queryset.filter(is_active=is_active.lower() in {"true", "1"})
        tipo = self.request.query_params.get("tipo")
        if tipo in User.TipoUsuario.values:
            queryset = queryset.filter(tipo=tipo)
        return queryset

    def perform_create(self, serializer):
        user = serializer.save()
        log_action(
            usuario=self.request.user,
            accion="user.create",
            entidad="User",
            entidad_id=user.pk,
            detalle={
                "email": user.email,
                "nombre": user.nombre,
                "tipo": user.tipo,
                "is_active": user.is_active,
            },
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(
            UserSerializer(serializer.instance).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(UserSerializer(serializer.instance).data)

    def perform_update(self, serializer):
        instance = serializer.instance
        is_active = serializer.validated_data.get("is_active", instance.is_active)
        deactivating = instance.is_active and is_active is False

        with transaction.atomic():
            # Bloquea a los superadmins activos para que dos desactivaciones
            # concurrentes no puedan dejar el panel sin administradores.
            list(
                User.objects.select_for_update()
                .filter(
                    is_active=True,
                    is_superuser=True,
                    tipo=User.TipoUsuario.ADMIN,
                )
                .values_list("pk", flat=True)
            )

            if deactivating:
                active_superusers = User.objects.filter(
                    is_active=True,
                    is_superuser=True,
                    tipo=User.TipoUsuario.ADMIN,
                ).count()
                if active_superusers <= 1:
                    raise ValidationError(
                        {"is_active": ["No se puede desactivar al último administrador activo."]}
                    )
                if instance.pk == self.request.user.pk:
                    raise ValidationError({"is_active": ["No puedes desactivar tu propia cuenta."]})

            user = serializer.save()

        log_action(
            usuario=self.request.user,
            accion="user.deactivate" if deactivating else "user.update",
            entidad="User",
            entidad_id=user.pk,
            detalle={
                "campos": sorted(serializer.validated_data.keys()),
                "email": user.email,
                "tipo": user.tipo,
                "is_active": user.is_active,
            },
        )

    @action(detail=True, methods=["post"], url_path="reset-password")
    def reset_password(self, request, pk=None):
        user = self.get_object()
        if not user.is_active:
            raise ValidationError(
                {
                    "detail": [
                        (
                            "El usuario está desactivado. Actívalo antes de "
                            "restablecer su contraseña."
                        )
                    ]
                }
            )

        try:
            send_password_reset_email(user)
        except PasswordResetEmailError as exc:
            raise PasswordResetEmailFailure() from exc

        log_action(
            usuario=request.user,
            accion="user.password_reset_requested",
            entidad="User",
            entidad_id=user.pk,
            detalle={"origen": "admin"},
        )
        return Response(
            {"detail": "Se envió un correo con instrucciones al usuario."},
            status=status.HTTP_202_ACCEPTED,
        )
