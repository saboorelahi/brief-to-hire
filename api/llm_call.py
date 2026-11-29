"""The one wrapper every agent call goes through.

It gives each call a 75-second limit and turns any failure into an LlmCallError whose
message is safe and clear enough to show the user. The stream in api/index.py sends that
message to the browser as an ErrorEvent, so a Run always ends with a clear message.
"""

import logging
from typing import Any

from pydantic_ai import Agent
from pydantic_ai.exceptions import (
    ModelAPIError,
    ModelAuthenticationError,
    ModelConnectionError,
    ModelNotFoundError,
    ModelQuotaExceededError,
    ModelRateLimitError,
    ModelRequestRejectedError,
    ModelServerError,
    ModelTimeoutError,
    ModelUnavailableError,
    RunTimedOut,
    UnexpectedModelBehavior,
)

from api.model_factory import ModelConfigError, build_model
from api.spend import DEMO_BUDGET_USED_UP
from api.tool_steps import ToolStepSink

LLM_CALL_TIMEOUT_SECONDS = 75

logger = logging.getLogger(__name__)


class LlmCallError(Exception):
    """An agent call failed. `str(error)` is the message to show the user; `budget_used_up`
    is True when the gateway refused because the demo budget is gone."""

    def __init__(self, message: str, *, budget_used_up: bool = False) -> None:
        super().__init__(message)
        self.budget_used_up = budget_used_up


def _provider_says_budget(error: ModelAPIError) -> bool:
    """Whether the AI service's own error reply says the spending budget is used up. LiteLLM
    answers that with an ordinary 4xx: type "budget_exceeded", message "Budget has been
    exceeded!". Only the provider's reply is checked, never the model's answer, which may
    quote a Brief that talks about budgets."""
    parts = [getattr(error, "provider_error_type", None), getattr(error, "body", None)]
    text = " ".join(str(part) for part in parts if part is not None).lower()
    return "budget_exceeded" in text or "budget has been exceeded" in text


def _is_budget_refusal(error: Exception) -> bool:
    return isinstance(error, ModelQuotaExceededError) or (
        isinstance(error, ModelAPIError) and _provider_says_budget(error)
    )


def _user_message(agent_name: str, error: Exception) -> str:
    match error:
        case RunTimedOut():
            reason = f"it took longer than {LLM_CALL_TIMEOUT_SECONDS} seconds"
        case ModelTimeoutError():
            reason = "the AI service took too long to answer"
        case ModelConfigError():
            reason = "the AI model isn't set up on the server"
        case ModelAuthenticationError():
            # LiteLLM also answers 401 when the key isn't allowed the requested model.
            reason = "the server's AI key was rejected, or isn't allowed this model"
        case ModelNotFoundError():
            reason = "the AI model name wasn't recognised"
        case ModelRateLimitError():
            reason = "too many requests at once; wait a minute and try again"
        case ModelRequestRejectedError():
            # After its subclasses (key rejected, model not found). Some providers answer an
            # unknown model name with a plain 400, which lands here.
            reason = "the AI service rejected the request; check the model name and settings"
        case ModelConnectionError():
            reason = "the AI service couldn't be reached"
        case ModelServerError() | ModelUnavailableError():
            reason = "the AI service is having problems; try again shortly"
        case UnexpectedModelBehavior():
            reason = "the AI's answer couldn't be read"
        case _:
            reason = "something went wrong"
    return f"The {agent_name} couldn't finish: {reason}."


async def call_agent[OutputT](
    agent: Agent[Any, str],
    prompt: str,
    *,
    task_instructions: str,
    output_type: type[OutputT],
    model_env_var: str,
    retries: int | None = None,
    on_tool_step: ToolStepSink | None = None,
) -> OutputT:
    """Run one task of `agent`: its role instructions plus `task_instructions`, returning
    `output_type`, with the model named by `model_env_var`. An agent with tools reports
    each tool call and result to `on_tool_step`."""
    agent_name = agent.name or "agent"
    try:
        model = build_model(model_env_var)
        result = await agent.run(
            prompt,
            model=model,
            instructions=task_instructions,
            output_type=output_type,
            retries=retries,
            deps=on_tool_step,
            timeout=LLM_CALL_TIMEOUT_SECONDS,
        )
    except Exception as error:
        logger.exception("%s call failed", agent_name)
        if _is_budget_refusal(error):
            # Checked first: a budget refusal can arrive as any of the API errors.
            raise LlmCallError(DEMO_BUDGET_USED_UP, budget_used_up=True) from error
        raise LlmCallError(_user_message(agent_name, error)) from error
    return result.output
