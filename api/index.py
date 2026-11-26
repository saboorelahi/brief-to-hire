"""Brief-to-Hire API: an ordinary FastAPI app.

Locally: `uvicorn api.index:app --reload --port 8000`. On Vercel the same `app` runs as a
Python function; Vercel-only settings live in `vercel.json`.
"""

import asyncio
from collections.abc import AsyncIterator
from typing import Literal

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from api.demo_events import DEMO_EVENTS

EVENT_INTERVAL_SECONDS = 2.0

app = FastAPI(title="Brief-to-Hire API")


class HealthResponse(BaseModel):
    status: Literal["ok"]


@app.get("/api/health")
def health() -> HealthResponse:
    return HealthResponse(status="ok")


async def _demo_event_stream() -> AsyncIterator[str]:
    for event in DEMO_EVENTS:
        if event.step > 1:
            await asyncio.sleep(EVENT_INTERVAL_SECONDS)
        yield f"data: {event.model_dump_json()}\n\n"


@app.post("/api/demo-run")
async def demo_run() -> StreamingResponse:
    """Stream the fake agent events as Server-Sent Events, a few seconds apart."""
    return StreamingResponse(
        _demo_event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
