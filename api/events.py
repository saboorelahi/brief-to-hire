"""Events streamed to the browser over Server-Sent Events during one request."""

from typing import Literal

from pydantic import BaseModel

from api.agents.reviewer import ChecklistItem
from api.run_state import Run
from api.tool_steps import ToolStep

AgentName = Literal[
    "Project Reader",
    "Tech Advisor",
    "Reviewer",
    "Bench Matcher",
    "Candidate Finder",
    "Interviewer",
]
# Where work can be handed: an agent, or the end of the Run.
HandoffTarget = AgentName | Literal["Kickoff Summary"]


class StepEvent(BaseModel):
    """Something an agent did, for the side panel."""

    type: Literal["step"] = "step"
    agent: AgentName
    message: str


class HandoffEvent(BaseModel):
    """Work passing to an agent or to the Kickoff Summary, with the reason, for the side panel."""

    type: Literal["handoff"] = "handoff"
    to: HandoffTarget
    reason: str


class ToolStepEvent(BaseModel):
    """A tool call an agent made, or its result, for the side panel."""

    type: Literal["tool"] = "tool"
    agent: AgentName
    step: ToolStep


class ChecklistEvent(BaseModel):
    """A Reviewer checklist, every item shown as passed or failed, for the side panel."""

    type: Literal["checklist"] = "checklist"
    agent: AgentName
    title: str
    items: list[ChecklistItem]


class HumanGate(BaseModel):
    """A point where the Run stops and waits for the user."""

    kind: Literal["pick_technology_option", "decide_close_match", "choose_candidate", "interview"]
    prompt: str


class RunUpdateEvent(BaseModel):
    """The updated Run state at the end of the request, and the Human Gate it waits at."""

    type: Literal["run"] = "run"
    run: Run
    human_gate: HumanGate | None = None


class ErrorEvent(BaseModel):
    """The request failed; `message` is shown to the user."""

    type: Literal["error"] = "error"
    message: str


SidePanelEvent = StepEvent | HandoffEvent | ToolStepEvent | ChecklistEvent
