"""The LangGraph graph: routes between agents, never pauses (ADR 0001).

Each request starts at the router, which picks the next agent from the Run state and emits
the handoff. Every agent node returns to the router. When the next step is a Human Gate (or
not built yet), the router ends the graph, and the browser holds the Run state until the
user acts. Compiled without a checkpointer; no node calls interrupt().
"""

from dataclasses import dataclass
from typing import Any, Literal

from langgraph.config import get_stream_writer
from langgraph.graph import END, START, StateGraph

from api.agents.project_reader import describe_reading, read_brief
from api.events import HandoffEvent, StepEvent
from api.run_state import Run

NodeName = Literal["project_reader"]


@dataclass(frozen=True)
class NextStep:
    node: NodeName
    handoff: HandoffEvent


def next_step(run: Run) -> NextStep | None:
    """The next agent to run, or None when the Run stops for the user."""
    if run.project_reading is None:
        return NextStep(
            "project_reader", HandoffEvent(to="Project Reader", reason="to read the Brief")
        )
    # Next comes the Tech Advisor (ticket 03).
    return None


def router(run: Run) -> dict[str, Any]:
    step = next_step(run)
    if step is not None:
        get_stream_writer()(step.handoff)
    return {}


def route_from_router(run: Run) -> str:
    step = next_step(run)
    return step.node if step is not None else END


async def project_reader_node(run: Run) -> dict[str, Any]:
    reading = await read_brief(run.brief.text)
    get_stream_writer()(StepEvent(agent="Project Reader", message=describe_reading(reading)))
    return {"project_reading": reading}


_builder = StateGraph(Run)
_builder.add_node("router", router)
_builder.add_node("project_reader", project_reader_node)
_builder.add_edge(START, "router")
_builder.add_conditional_edges("router", route_from_router, ["project_reader", END])
_builder.add_edge("project_reader", "router")

graph = _builder.compile()
