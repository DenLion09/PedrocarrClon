"""Serializers del módulo de usuarios y autenticación."""

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers, status
from rest_framework.exceptions import APIException, PermissionDenied

User = get_user_model()


class InvalidCredentials(APIException):
    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = "Correo o contraseña incorrectos."
    default_code = "invalid_credentials"


def _normalize_email(value: str) -> str:
    return value.strip().lower()


def _validate_unique_email(value: str, instance: User | None = None) -> str:
    value = _normalize_email(value)
    queryset = User.objects.filter(email__iexact=value)
    if instance is not None and instance.pk:
        queryset = queryset.exclude(pk=instance.pk)
    if queryset.exists():
        raise serializers.ValidationError("Ya existe un usuario con este correo.")
    return value


def _validate_new_password(password: str, user: User | None = None) -> str:
    try:
        validate_password(password, user=user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError({"password": list(exc.messages)}) from exc
    return password


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = _normalize_email(attrs["email"])
        password = attrs["password"]

        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            # Mantiene un costo similar al caso con usuario existente.
            User().set_password(password)
            raise InvalidCredentials()

        if not user.check_password(password):
            raise InvalidCredentials()

        if not user.is_active:
            raise PermissionDenied("La cuenta está desactivada.")

        if not user.is_superuser:
            raise PermissionDenied("Solo los superadmins pueden acceder al panel.")

        attrs["user"] = user
        return attrs


class UserSerializer(serializers.ModelSerializer):
    """Representación de un usuario superadmin (solo lectura)."""

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "nombre",
            "is_active",
            "is_superuser",
            "is_staff",
            "date_joined",
            "last_login",
        )
        read_only_fields = fields


class UserCreateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    class Meta:
        model = User
        fields = ("id", "email", "nombre", "password", "is_active")
        read_only_fields = ("id",)

    def validate_email(self, value: str) -> str:
        return _validate_unique_email(value)

    def validate(self, attrs):
        attrs["password"] = _validate_new_password(
            attrs["password"],
            user=User(email=attrs.get("email", ""), nombre=attrs.get("nombre", "")),
        )
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(
            **validated_data,
            is_staff=True,
            is_superuser=True,
        )
        user.set_password(password)
        user.save()
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField()

    class Meta:
        model = User
        fields = ("email", "nombre", "is_active")

    def validate_email(self, value: str) -> str:
        return _validate_unique_email(value, self.instance)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value: str) -> str:
        return _normalize_email(value)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        user = self._get_user(attrs["uid"])
        if user is None or not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                {"token": "El enlace de restablecimiento no es válido o expiró."}
            )

        attrs["password"] = _validate_new_password(attrs["password"], user=user)
        attrs["user"] = user
        return attrs

    @staticmethod
    def _get_user(uidb64: str) -> User | None:
        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            return User.objects.get(pk=uid, is_active=True, is_superuser=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return None

    def save(self, **kwargs) -> User:
        user = self.validated_data["user"]
        user.set_password(self.validated_data["password"])
        user.save(update_fields=["password"])
        return user
