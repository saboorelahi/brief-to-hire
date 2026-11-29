"""Spend tracking: stop new Runs before the LLM budget is gone (docs/requirements.md §7).

LiteLLM reports the app key's spend at `GET /key/info` (found in ticket 04). Other providers,
such as OpenRouter for local development, don't answer it: then spend is unknown and Runs
go ahead, because a failed spend lookup shouldn't block the demo. A budget refusal in the
middle of a Run is still turned into the same friendly message by the LLM-call wrapper.
"""

import logging
import os
import time

import httpx
from pydantic import BaseModel

# The cap in US dollars. When unset, the key's own budget minus a small margin is used.
SPEND_CAP_ENV_VAR = "LLM_SPEND_CAP_USD"
# Kept free under the key's budget when no cap is set, so a Run started near the limit can
# finish (a Run costs well under one cent).
SPEND_MARGIN_USD = 0.50
SPEND_CACHE_SECONDS = 60
SPEND_LOOKUP_TIMEOUT_SECONDS = 3.0

DEMO_BUDGET_USED_UP = (
    "The demo budget is used up, so no more agent steps can run. Thank you for trying "
    "Brief-to-Hire!"
)

logger = logging.getLogger(__name__)


class KeySpend(BaseModel):
    """What the gateway reports for the app's key, in US dollars."""

    spend: float
    max_budget: float | None = None


class _KeyInfoResponse(BaseModel):
    """LiteLLM's GET /key/info reply: the key's details under "info"."""

    info: KeySpend


_cached: tuple[float, KeySpend | None] | None = None  # (time read, spend)


def _key_info_url(base_url: str) -> str:
    """LiteLLM serves /key/info at its root, beside the OpenAI-style /v1 routes."""
    root = base_url.rstrip("/").removesuffix("/v1")
    return f"{root}/key/info"


async def _read_key_spend() -> KeySpend | None:
    """The key's spend from the gateway, or None if it can't be read for any reason: the
    lookup must never stop a Run by failing."""
    base_url = os.environ.get("LLM_BASE_URL", "").strip()
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    if not base_url or not api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=SPEND_LOOKUP_TIMEOUT_SECONDS) as client:
            response = await client.get(
                _key_info_url(base_url), headers={"Authorization": f"Bearer {api_key}"}
            )
        if response.status_code != 200:
            return None
        return _KeyInfoResponse.model_validate_json(response.content).info
    except Exception:
        logger.warning("Couldn't read the key's spend; letting the Run go ahead", exc_info=True)
        return None


async def key_spend() -> KeySpend | None:
    """The key's spend, read at most once a minute per server instance."""
    global _cached
    now = time.monotonic()
    if _cached is None or now - _cached[0] > SPEND_CACHE_SECONDS:
        _cached = (now, await _read_key_spend())
    return _cached[1]


def spend_cap(key: KeySpend) -> float | None:
    """The cap from LLM_SPEND_CAP_USD, or else the key's budget minus the margin."""
    configured = os.environ.get(SPEND_CAP_ENV_VAR, "").strip()
    if configured:
        try:
            return float(configured)
        except ValueError:
            logger.warning("%s is not a number; using the key's budget", SPEND_CAP_ENV_VAR)
    if key.max_budget is None:
        return None
    return key.max_budget - SPEND_MARGIN_USD


async def budget_used_up() -> bool:
    """Whether spend has reached the cap, so a new Run must not start."""
    key = await key_spend()
    if key is None:
        return False
    cap = spend_cap(key)
    return cap is not None and key.spend >= cap
