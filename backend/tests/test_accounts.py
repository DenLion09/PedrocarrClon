import pytest

from apps.accounts.models import User


@pytest.mark.django_db
def test_create_superuser_uses_email_as_username():
    user = User.objects.create_superuser(email="admin@example.com", password="secreto123")

    assert user.email == "admin@example.com"
    assert user.check_password("secreto123")
    assert user.is_superuser is True
    assert user.is_staff is True
    assert user.is_active is True
