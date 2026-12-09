import pytest
from django.core.cache import cache


@pytest.fixture(autouse=True)
def _clear_cache():
    """Evita que el throttling de un test afecte al siguiente."""

    cache.clear()
    yield
    cache.clear()
