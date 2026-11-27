"""Tool steps: an agent's tool calls and results, reported live for the side panel."""

from collections.abc import Callable
from typing import Literal

from pydantic import BaseModel


class ToolStep(BaseModel):
    """A tool call an agent made, or its result."""

    tool: str
    phase: Literal["call", "result"]
    detail: str


# Agents with tools take this as their deps; each tool reports its call and its result.
ToolStepSink = Callable[[ToolStep], None]


def report_tool_step(
    sink: ToolStepSink | None, tool: str, phase: Literal["call", "result"], detail: str
) -> None:
    if sink:
        sink(ToolStep(tool=tool, phase=phase, detail=detail))
