"""Shared test setup. Tests never call a real model or the LLM gateway.

- Pydantic AI refuses any real model request (ALLOW_MODEL_REQUESTS = False).
- The LLM environment variables are removed for every test, so neither the model factory nor
  the spend lookup can reach a provider.
- `use_model` swaps the model every agent call gets for a fake one (TestModel or
  FunctionModel) through the one LLM-call wrapper.
"""

import os
from collections.abc import Callable, Iterator

import pydantic_ai.models
import pytest
from pydantic_ai.models import Model

import api.llm_call
import api.spend

os.environ.setdefault("PYDANTIC_AI_NO_BANNER", "1")
pydantic_ai.models.ALLOW_MODEL_REQUESTS = False


@pytest.fixture(autouse=True)
def no_live_provider(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    for name in ("LLM_BASE_URL", "LLM_API_KEY", "LLM_SPEND_CAP_USD"):
        monkeypatch.delenv(name, raising=False)
    api.spend._cached = None
    yield
    api.spend._cached = None


@pytest.fixture
def use_model(monkeypatch: pytest.MonkeyPatch) -> Callable[[Model], None]:
    """Make every agent call use `model`."""

    def use(model: Model) -> None:
        monkeypatch.setattr(api.llm_call, "build_model", lambda _env_var: model)

    return use
