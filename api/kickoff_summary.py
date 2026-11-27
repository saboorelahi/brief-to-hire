"""The Kickoff Summary: the one-page result of a Run (docs/requirements.md §5.7).

Built by plain code from the Run state, with no LLM call: every fact in it comes from the
agents' earlier work and the user's decisions. Its Markdown is what the user copies.
"""

import calendar
from datetime import date
from typing import TYPE_CHECKING

from pydantic import BaseModel, computed_field

from api.agents.project_reader import ProjectNeed
from api.agents.tech_advisor import TechnologyCheck

if TYPE_CHECKING:
    from api.run_state import Run


def one_month_after(day: date) -> date:
    """The same day next month, or that month's last day if it is shorter."""
    year, month = (day.year + 1, 1) if day.month == 12 else (day.year, day.month + 1)
    return date(year, month, min(day.day, calendar.monthrange(year, month)[1]))


def hire_start_date() -> date:
    """A hired Candidate starts one month from today (§5.6)."""
    return one_month_after(date.today())


def format_day(day: date) -> str:
    """E.g. '27 Dec 2026'."""
    return f"{day.day} {day:%b %Y}"


class TeamRole(BaseModel):
    title: str
    count: int
    is_focus_role: bool


class KickoffSummary(BaseModel):
    """The one-page result of a Run; `markdown` is the same content as Markdown."""

    project: str
    needs: list[ProjectNeed]
    technology: str
    duration: str
    team_size: int
    team: list[TeamRole]
    focus_role: str
    # Who fills the Focus Role, and how, e.g. "hired Candidate, Interview average 4.2 of 5 (Fit)".
    filled_by: str
    filled_how: str
    start_date: date
    onboarding_notes: list[str]
    risk_notes: list[str]

    @computed_field
    @property
    def markdown(self) -> str:
        return kickoff_markdown(self)


def _people(count: int) -> str:
    return "1 person" if count == 1 else f"{count} people"


def kickoff_markdown(summary: KickoffSummary) -> str:
    """The Kickoff Summary as Markdown, for display, Copy and print."""
    lines = ["# Kickoff Summary", "", summary.project, "", "## Project needs", ""]
    # Names on one line, to keep to one page; each need's skills are in the Technology Plan.
    lines += ["; ".join(need.name for need in summary.needs)]
    lines += [
        "",
        "## Technology and timeline",
        "",
        f"- **Technology:** {summary.technology}",
        f"- **Timeline:** {summary.duration} to a first release, {summary.team_size} people",
        "",
        "## Team",
        "",
    ]
    for role in summary.team:
        if role.is_focus_role:
            line = (
                f"- **{role.title}** (Focus Role, {_people(role.count)}): {summary.filled_by}, "
                f"{summary.filled_how}."
            )
            if role.count > 1:
                line += f" {role.count - 1} more to be staffed."
        else:
            line = f"- **{role.title}** ({_people(role.count)}): to be staffed"
        lines.append(line)
    lines += [
        "",
        "## Start date",
        "",
        f"**{format_day(summary.start_date)}**: {summary.filled_by} starts in the Focus Role, "
        "one month from today.",
        "",
        "## First-day onboarding notes",
        "",
    ]
    lines += [f"- {note}" for note in summary.onboarding_notes]
    lines += ["", "## Risk notes", ""]
    lines += [f"- {note}" for note in summary.risk_notes]
    return "\n".join(lines) + "\n"


def _sentence(text: str) -> str:
    text = text.strip()
    return text if text.endswith((".", "!", "?")) else f"{text}."


def _weakest_spots(run: "Run") -> list[str]:
    """The weak spots whose Interview answers averaged below 3, weakest first."""
    assert run.interview_questions is not None and run.interview_scores is not None
    by_spot: dict[str, list[int]] = {}
    for question, score in zip(
        run.interview_questions.questions, run.interview_scores, strict=True
    ):
        if score is not None:
            by_spot.setdefault(question.weak_spot, []).append(score)
    averages = {spot: sum(scores) / len(scores) for spot, scores in by_spot.items()}
    return sorted((spot for spot, avg in averages.items() if avg < 3), key=averages.__getitem__)


def build_kickoff_summary(run: "Run") -> KickoffSummary:
    """The Kickoff Summary for a Run whose Interview ended in Hire."""
    reading, plan = run.project_reading, run.technology_plan
    chosen = run.ranked_candidate_to_interview()
    average, is_fit = run.interview_average(), run.interview_is_fit()
    assert reading is not None and plan is not None and chosen is not None
    assert average is not None and is_fit is not None

    name = chosen.candidate.name
    first_name = name.split()[0]
    start = hire_start_date()
    focus = plan.focus_planned_role()

    onboarding = [
        f"Before day one, set up {first_name}'s accounts, repository access and a working "
        f"{plan.technology} development setup.",
        f"Walk {first_name} through the Brief, the Technology Plan and who will fill the "
        "other roles.",
    ]
    if focus.covers_needs:
        onboarding.append(
            f"Start with the needs the Focus Role works on: {', '.join(focus.covers_needs)}."
        )
    weakest = _weakest_spots(run)
    if weakest:
        onboarding.append(
            f"Pair {first_name} with a senior teammate on the areas their Interview answers "
            f"were weakest: {'; '.join(weakest)}."
        )
    else:
        onboarding.append(
            f"{first_name}'s Interview answers scored 3 or more on every weak spot probed; "
            "check in on them at the end of the first week."
        )

    risks = []
    reviews = [
        ("Technology Plan", run.technology_plan_review),
        ("interview questions", run.interview_questions_review),
    ]
    for subject, review in reviews:
        for item in review.items if review else []:
            if not item.passed:
                risks.append(f"Reviewer concern about the {subject}: {_sentence(item.note)}")
    if not is_fit:
        risks.append(
            f"The Interview average was {average:.1f} of 5, which is Not a fit; plan extra "
            "support for the first weeks."
        )
    risks.append(f"From the Candidate Finder: {_sentence(chosen.risk)}")
    choice = run.technology_choice()
    if isinstance(choice, TechnologyCheck):
        if not choice.makes_sense:
            risks.append(
                f"Tech Advisor concern about the client's choice: {_sentence(choice.assessment)}"
            )
        label, points = "Risks of", choice.risks
    else:
        label, points = "Trade-offs of", choice.trade_offs if choice else []
    if points:
        joined = "; ".join(point.strip().rstrip(".") for point in points)
        risks.append(f"{label} {plan.technology}: {joined}.")
    others = plan.team_size - 1
    if others > 0:
        risks.append(
            f"{others} more {'person is' if others == 1 else 'people are'} still to be staffed; "
            f"the timeline ({plan.duration}) depends on them joining soon."
        )
    risks.append(
        f"{first_name} starts on {format_day(start)}, one month from today, so work on the "
        "Focus Role waits until then."
    )

    return KickoffSummary(
        project=reading.summary,
        needs=reading.needs,
        technology=plan.technology,
        duration=plan.duration,
        team_size=plan.team_size,
        team=[
            TeamRole(
                title=role.title, count=role.count, is_focus_role=role.title == plan.focus_role
            )
            for role in plan.roles
        ],
        focus_role=plan.focus_role,
        filled_by=name,
        filled_how=f"hired Candidate, Interview average {average:.1f} of 5 "
        f"({'Fit' if is_fit else 'Not a fit'})",
        start_date=start,
        onboarding_notes=onboarding,
        risk_notes=risks,
    )
