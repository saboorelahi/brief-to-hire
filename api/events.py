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


class SendBackEvent(BaseModel):
    """The Reviewer sending work back to the agent that made it, with its failed checklist
    items, for the side panel. It is that agent's handoff."""

    type: Literal["send_back"] = "send_back"
    to: AgentName
    # What is sent back, e.g. "the Technology Plan".
    work: str
    failed_items: list[ChecklistItem]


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
    # A re-check after a send-back still failed: the Run continues, and its concerns are
    # carried into the Kickoff Summary's risk notes.
    concerns_carried: bool = False


class HumanGate(BaseModel):
    """A point where the Run stops and waits for the user."""

    kind: Literal[
        "answer_follow_up",
        "pick_technology_option",
        "choose_role",
        "decide_bench_match",
        "choose_candidate",
        "interview",
    ]
    prompt: str


class RunProgressEvent(BaseModel):
    """The Run state after an agent finished, mid-request. If the connection drops before the
    request ends, the browser still has every finished agent's work, so Retry carries on
    from there instead of paying for that work twice."""

    type: Literal["progress"] = "progress"
    run: Run


class RunUpdateEvent(BaseModel):
    """The updated Run state at the end of the request, and the Human Gate it waits at."""

    type: Literal["run"] = "run"
    run: Run
    human_gate: HumanGate | None = None


class ErrorEvent(BaseModel):
    """The request failed; `message` is shown to the user."""

    type: Literal["error"] = "error"
    message: str
    # The demo budget is used up: shown as a calm notice, with no Retry (it can't help).
    budget_used_up: bool = False


SidePanelEvent = StepEvent | HandoffEvent | SendBackEvent | ToolStepEvent | ChecklistEvent
