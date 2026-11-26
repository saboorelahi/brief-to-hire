"""The one place that builds model clients, from environment variables only.

Switching from OpenRouter (local) to LiteLLM (deployed) is a change of LLM_BASE_URL,
LLM_API_KEY and the per-agent model names, never of code.
"""

import os
from functools import cache

from pydantic_ai.models.openai import OpenAIChatModel
from pydantic_ai.providers.openai import OpenAIProvider


class ModelConfigError(Exception):
    """A required environment variable is missing."""


def _require_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise ModelConfigError(f"Environment variable {name} is not set.")
    return value


@cache
def _provider(base_url: str, api_key: str) -> OpenAIProvider:
    return OpenAIProvider(base_url=base_url, api_key=api_key)


def build_model(model_env_var: str) -> OpenAIChatModel:
    """Build the model named by `model_env_var` (for example PROJECT_READER_MODEL)."""
    provider = _provider(_require_env("LLM_BASE_URL"), _require_env("LLM_API_KEY"))
    return OpenAIChatModel(_require_env(model_env_var), provider=provider)
