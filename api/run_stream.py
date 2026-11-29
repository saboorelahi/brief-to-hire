"""Running one stage of a Run and streaming its events as Server-Sent Events.

This module loads the agents, Pydantic AI and LangGraph. api/index.py imports it only when
a Run starts, so the API wakes quickly for the Brief screen.
"""

import logging
from collections.abc import AsyncIterator

from pydantic import BaseModel

from api.events import ErrorEvent, RunProgressEvent, RunUpdateEvent, SidePanelEvent
from api.graph import graph, human_gate
from api.llm_call import LlmCallError
from api.run_state import Run
from api.spend import DEMO_BUDGET_USED_UP, budget_used_up

logger = logging.getLogger(__name__)


class RunRequest(BaseModel):
    run: Run


def _sse(event: BaseModel) -> str:
    return f"data: {event.model_dump_json()}\n\n"


async def stream_run_stage(run: Run) -> AsyncIterator[str]:
    """Run the graph from the router to the next Human Gate, streaming its events."""
    latest = run
    try:
        # A new Run doesn't start once spend reaches the cap; a Run in progress may finish.
        is_new_run = run.project_reading is None
        if is_new_run and await budget_used_up():
            yield _sse(RunUpdateEvent(run=run))
            yield _sse(ErrorEvent(message=DEMO_BUDGET_USED_UP, budget_used_up=True))
            return
        async for mode, chunk in graph.astream(run, stream_mode=["custom", "values"]):
            if mode == "custom" and isinstance(chunk, SidePanelEvent):
                yield _sse(chunk)
            elif mode == "values":
                state = Run.model_validate(chunk)
                if state != latest:  # the router changes nothing; agent nodes do
                    yield _sse(RunProgressEvent(run=state))
                latest = state
    except Exception as error:
        if not isinstance(error, LlmCallError):
            logger.exception("Run stage failed")
        if isinstance(error, LlmCallError):
            event = ErrorEvent(message=str(error), budget_used_up=error.budget_used_up)
        else:
            event = ErrorEvent(message="Something went wrong on the server. Please try again.")
        # Keep the work of agents that finished before the failure, so a retry doesn't redo it.
        yield _sse(RunUpdateEvent(run=latest))
        yield _sse(event)
        return
    yield _sse(RunUpdateEvent(run=latest, human_gate=human_gate(latest)))
