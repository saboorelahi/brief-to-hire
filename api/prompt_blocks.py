"""Pieces of agent prompts that more than one agent shares."""

from pydantic import BaseModel
from pydantic_ai import format_as_xml


def user_text_block(tag: str, text: str) -> str:
    """Text the user typed, wrapped in <tag> tags it can't close early: data, not
    instructions, for the agent."""
    safe_text = text.replace(f"</{tag}>", "")
    return f"<{tag}>\n{safe_text}\n</{tag}>"


def brief_block(brief_text: str) -> str:
    """The Brief wrapped in <brief> tags, unable to close the tag early."""
    return user_text_block("brief", brief_text)


def data_block(tag: str, data: BaseModel) -> str:
    """Earlier agents' typed output, as XML the model can read."""
    return format_as_xml(data, root_tag=tag)


def concerns_block(concerns: list[str]) -> str:
    """The Reviewer's concerns that sent work back, for the agent that fixes it."""
    lines = "\n".join(f"- {concern}" for concern in concerns)
    return f"<reviewer_concerns>\n{lines}\n</reviewer_concerns>"
