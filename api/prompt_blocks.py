"""Pieces of agent prompts that more than one agent shares."""

from pydantic import BaseModel
from pydantic_ai import format_as_xml


def user_text_block(tag: str, text: str) -> str:
    """Text the user typed, wrapped in <tag> tags it can't close early: data, not
    instructions, for the agent."""
    safe_text = text.replace(f"</{tag}>", "")
    return f"<{tag}>\n{safe_text}\n</{tag}>"


# Every task that reads the Brief gets this, so all agents treat such a Brief the same way.
TECHNICAL_ONLY_BRIEF = """\
A Brief may give only technical details, with no product story: a role posting, or a list of
skills or technologies. That is a complete Brief: a request to staff the role those details
describe. Missing product details are not a gap, a risk or a reason to ask a question.
"""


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
