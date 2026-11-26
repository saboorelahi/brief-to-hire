"""Events streamed to the browser over Server-Sent Events during one request."""

from typing import Literal

from pydantic import BaseModel

from api.run_state import Run

AgentName = Literal[
    "Project Reader",
    "Tech Advisor",
    "Reviewer",
    "Bench Matcher",
    "Candidate Finder",
    "Interviewer",
]


class StepEvent(BaseModel):
    """Something an agent did, for the side panel."""

    type: Literal["step"] = "step"
    agent: AgentName
    message: str


class HandoffEvent(BaseModel):
    """Work passing to an agent, with the reason, for the side panel."""

    type: Literal["handoff"] = "handoff"
    to: AgentName
    reason: str


class RunUpdateEvent(BaseModel):
    """The updated Run state at the end of the request."""

    type: Literal["run"] = "run"
    run: Run


class ErrorEvent(BaseModel):
    """The request failed; `message` is shown to the user."""

    type: Literal["error"] = "error"
    message: str


SidePanelEvent = StepEvent | HandoffEvent
