"""Comprobaciones de la configuración de seguridad y de los checks propios."""

from django.conf import settings
from django.test import override_settings
from rest_framework.test import APIClient

from apps.core.checks import check_allowed_hosts, check_production_secret_key


def test_cookie_flags_follow_debug_mode():
    assert settings.SESSION_COOKIE_HTTPONLY is True
    assert settings.SESSION_COOKIE_SAMESITE == "Lax"
    assert settings.CSRF_COOKIE_SAMESITE == "Lax"
    # La SPA necesita leer la cookie CSRF para enviar X-CSRFToken.
    assert settings.CSRF_COOKIE_HTTPONLY is False
    assert settings.SESSION_COOKIE_SECURE is (not settings.DEBUG)
    assert settings.CSRF_COOKIE_SECURE is (not settings.DEBUG)


def test_security_headers_are_enabled():
    assert settings.SECURE_CONTENT_TYPE_NOSNIFF is True
    assert settings.SECURE_REFERRER_POLICY == "same-origin"
    assert settings.SECURE_CROSS_ORIGIN_OPENER_POLICY == "same-origin"
    assert settings.X_FRAME_OPTIONS == "DENY"


def test_responses_include_security_headers():
    response = APIClient().get("/api/v1/health/")

    assert response.status_code == 200
    assert response["X-Content-Type-Options"] == "nosniff"
    assert response["X-Frame-Options"] == "DENY"
    assert response["Referrer-Policy"] == "same-origin"
    assert response["Cross-Origin-Opener-Policy"] == "same-origin"


def test_cors_never_allows_wildcards_with_credentials():
    assert settings.CORS_ALLOW_ALL_ORIGINS is False
    assert settings.CORS_ALLOW_CREDENTIALS is True
    assert "*" not in settings.CORS_ALLOWED_ORIGINS


def test_sensitive_endpoints_are_throttled():
    assert (
        "rest_framework.throttling.AnonRateThrottle"
        in settings.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"]
    )
    rates = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
    assert rates["login"]
    assert rates["password_reset"]
    assert rates["anon"]
    assert rates["user"]


def test_password_validators_are_configured():
    names = {
        validator["NAME"].rsplit(".", 1)[-1] for validator in settings.AUTH_PASSWORD_VALIDATORS
    }
    assert {
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    } <= names


@override_settings(DEBUG=False, SECRET_KEY="django-insecure-dev-only-change-me")
def test_secret_key_check_rejects_insecure_key_in_production():
    errors = check_production_secret_key(None)

    assert [error.id for error in errors] == ["core.E001"]


@override_settings(DEBUG=True, SECRET_KEY="django-insecure-dev-only-change-me")
def test_secret_key_check_allows_development():
    assert check_production_secret_key(None) == []


@override_settings(DEBUG=False, ALLOWED_HOSTS=["*"])
def test_allowed_hosts_check_rejects_wildcard_in_production():
    errors = check_allowed_hosts(None)

    assert [error.id for error in errors] == ["core.E002"]


@override_settings(DEBUG=False, ALLOWED_HOSTS=["panel.pedrocarr.cu"])
def test_allowed_hosts_check_accepts_explicit_domains():
    assert check_allowed_hosts(None) == []
