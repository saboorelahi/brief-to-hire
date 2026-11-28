"""Pieces of agent prompts that more than one agent shares."""

from pydantic import BaseModel
from pydantic_ai import format_as_xml


def brief_block(brief_text: str) -> str:
    """The Brief wrapped in <brief> tags, unable to close the tag early."""
    safe_text = brief_text.replace("</brief>", "")
    return f"<brief>\n{safe_text}\n</brief>"


def data_block(tag: str, data: BaseModel) -> str:
    """Earlier agents' typed output, as XML the model can read."""
    return format_as_xml(data, root_tag=tag)


def concerns_block(concerns: list[str]) -> str:
    """The Reviewer's concerns that sent work back, for the agent that fixes it."""
    lines = "\n".join(f"- {concern}" for concern in concerns)
    return f"<reviewer_concerns>\n{lines}\n</reviewer_concerns>"
