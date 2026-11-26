"""Brief-to-Hire API: an ordinary FastAPI app.

Locally: `uvicorn api.index:app --reload --port 8000 --env-file .env`. On Vercel the same
`app` runs as a Python function; Vercel-only settings live in `vercel.json`.
"""

import json
import logging
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, TypeAdapter

from api.agents.project_reader import TechnologyStatus
from api.events import ErrorEvent, RunUpdateEvent, SidePanelEvent
from api.graph import graph, human_gate
from api.llm_call import LlmCallError
from api.run_state import Run

SAMPLE_BRIEFS_PATH = Path(__file__).resolve().parent.parent / "data" / "sample_briefs.json"

logger = logging.getLogger(__name__)

app = FastAPI(title="Brief-to-Hire API")


class HealthResponse(BaseModel):
    status: Literal["ok"]


class SampleBrief(BaseModel):
    id: str
    title: str
    technology: TechnologyStatus
    text: str


class RunRequest(BaseModel):
    run: Run


@app.get("/api/health")
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@app.get("/api/sample-briefs")
def sample_briefs() -> list[SampleBrief]:
    raw = json.loads(SAMPLE_BRIEFS_PATH.read_text(encoding="utf-8"))
    return TypeAdapter(list[SampleBrief]).validate_python(raw)


def _sse(event: BaseModel) -> str:
    return f"data: {event.model_dump_json()}\n\n"


async def _run_stage_events(run: Run) -> AsyncIterator[str]:
    """Run the graph from the router to the next Human Gate, streaming its events."""
    latest = run
    try:
        async for mode, chunk in graph.astream(run, stream_mode=["custom", "values"]):
            if mode == "custom" and isinstance(chunk, SidePanelEvent):
                yield _sse(chunk)
            elif mode == "values":
                latest = Run.model_validate(chunk)
    except Exception as error:
        if not isinstance(error, LlmCallError):
            logger.exception("Run stage failed")
        message = (
            str(error)
            if isinstance(error, LlmCallError)
            else "Something went wrong on the server. Please try again."
        )
        # Keep the work of agents that finished before the failure, so a retry doesn't redo it.
        yield _sse(RunUpdateEvent(run=latest))
        yield _sse(ErrorEvent(message=message))
        return
    yield _sse(RunUpdateEvent(run=latest, human_gate=human_gate(latest)))


@app.post("/api/run")
async def run_stage(request: RunRequest) -> StreamingResponse:
    """Take the Run state, run it to the next Human Gate, and stream what happens as SSE."""
    return StreamingResponse(
        _run_stage_events(request.run),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
