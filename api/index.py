"""Brief-to-Hire API: an ordinary FastAPI app.

Locally: `uvicorn api.index:app --reload --port 8000 --env-file .env`. On Vercel the same
`app` runs as a Python function; Vercel-only settings live in `vercel.json`.
"""

from typing import Literal

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ValidationError

from api.sample_data import SampleBrief, load_sample_briefs

app = FastAPI(title="Brief-to-Hire API")


class HealthResponse(BaseModel):
    status: Literal["ok"]


@app.get("/api/health")
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@app.get("/api/sample-briefs")
def sample_briefs() -> list[SampleBrief]:
    return load_sample_briefs()


@app.post("/api/run")
async def run_stage(request: Request) -> StreamingResponse:
    """Take the Run state, run it to the next Human Gate, and stream what happens as SSE.

    The body is validated with the Pydantic RunRequest model here rather than in the
    signature, so the agent code loads on the first Run instead of when the API starts.
    """
    from api.run_stream import RunRequest, stream_run_stage  # loaded here: see docstring

    try:
        body = RunRequest.model_validate_json(await request.body())
    except ValidationError as error:
        raise RequestValidationError(error.errors()) from error
    return StreamingResponse(
        stream_run_stage(body.run),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
