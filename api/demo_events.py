"""Fake agent events for the deploy test (ticket 01).

They stand in for the side-panel events the real agents emit, so the hosting plan can be
proven before any agent code exists. Kept in its own module to prove that files in `api/`
can import each other on Vercel.
"""

from pydantic import BaseModel


class DemoEvent(BaseModel):
    """One fake side-panel event."""

    step: int
    total: int
    agent: str
    message: str


_DEMO_SCRIPT: list[tuple[str, str]] = [
    ("Project Reader", "Reading the Brief"),
    ("Project Reader", "Found 4 needs; technology is open → Tech Advisor"),
    ("Tech Advisor", "Comparing 3 technology options"),
    ("Reviewer", "✓ Every need is covered by a role"),
    ("Bench Matcher", "Searching the Bench for the Focus Role"),
]

DEMO_EVENTS: list[DemoEvent] = [
    DemoEvent(step=i, total=len(_DEMO_SCRIPT), agent=agent, message=message)
    for i, (agent, message) in enumerate(_DEMO_SCRIPT, start=1)
]
