"""The Kickoff Summary: the one-page result of a Run (docs/requirements.md §5.7).

Built by plain code from the Run state, with no LLM call: every fact in it comes from the
agents' earlier work and the user's decisions. Its Markdown is what the user copies.
"""

import calendar
from dataclasses import dataclass
from datetime import date, timedelta
from typing import TYPE_CHECKING

from pydantic import BaseModel, computed_field

from api.agents.bench_matcher import start_date
from api.agents.interviewer import fit_label
from api.agents.project_reader import ProjectNeed
from api.agents.tech_advisor import TechnologyCheck, TechnologyPlan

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
    # True when the user ended the Run without hiring: nobody fills the Focus Role.
    focus_role_open: bool
    # Who fills the Focus Role, and how, e.g. "hired Candidate, Interview average 4.2 of 5 (Fit)";
    # or "Still open" when the user ended the Run without hiring.
    filled_by: str
    filled_how: str
    # Every Interview for the Focus Role, e.g. "Zarin Qadeer: 3.7 of 5, Fit (hired)". Listed
    # only when there was more than one, or when the Focus Role is still open.
    interviews: list[str]
    # None while the Focus Role is still open.
    start_date: date | None
    # The sentence after the start date, e.g. "… starts in the Focus Role, one month from today."
    start_note: str
    onboarding_notes: list[str]
    # Only for a Close Match assigned with training.
    training_notes: list[str]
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
            if role.count > 1 and not summary.focus_role_open:
                line += f" {role.count - 1} more to be staffed."
        else:
            line = f"- **{role.title}** ({_people(role.count)}): to be staffed"
        lines.append(line)
    if summary.interviews:
        lines += ["", f"**Interviews for the Focus Role:** {'; '.join(summary.interviews)}."]
    start = format_day(summary.start_date) if summary.start_date else "Not set"
    lines += [
        "",
        "## Start date",
        "",
        f"**{start}**: {summary.start_note}",
        "",
        "## First-day onboarding notes",
        "",
    ]
    lines += [f"- {note}" for note in summary.onboarding_notes]
    if summary.training_notes:
        lines += ["", "## Training notes", ""]
        lines += [f"- {note}" for note in summary.training_notes]
    lines += ["", "## Risk notes", ""]
    lines += [f"- {note}" for note in summary.risk_notes]
    return "\n".join(lines) + "\n"


def _first_name(name: str) -> str:
    return name.split()[0]


def _sentence(text: str) -> str:
    text = text.strip()
    return text if text.endswith((".", "!", "?")) else f"{text}."


@dataclass(frozen=True)
class _Staffing:
    """How the Focus Role is filled (or that it is still open), and the notes that depend on it."""

    name: str
    # How the notes refer to them: a first name, or "the new team member" for a Placeholder
    # Candidate. None while the Focus Role is still open.
    referred_to_as: str | None
    # True when nobody fills the Focus Role: the user ended the Run without hiring.
    focus_role_open: bool
    filled_how: str
    start_date: date | None
    start_note: str
    onboarding: list[str]
    training: list[str]
    risks: list[str]
    # The last risk note, about waiting for the start date; None if they start tomorrow.
    start_risk: str | None


def _interview_lines(run: "Run") -> list[str]:
    """Every Interview for the Focus Role, oldest first: earlier ones, then the current one."""
    lines = []
    for earlier in run.earlier_interviews:
        entry = run.ranked_candidate(earlier.candidate_id)
        assert entry is not None
        average = earlier.average()
        lines.append(f"{entry.candidate.name}: {average:.1f} of 5, {fit_label(average)}")
    chosen, average = run.ranked_candidate_to_interview(), run.interview_average()
    if chosen is not None and average is not None:
        hired = " (hired)" if run.interview_decision == "hire" else ""
        lines.append(f"{chosen.candidate.name}: {average:.1f} of 5, {fit_label(average)}{hired}")
    return lines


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


def _hire_staffing(run: "Run") -> _Staffing:
    """The Focus Role filled by the Candidate the user hired after the Interview."""
    chosen = run.ranked_candidate_to_interview()
    average, is_fit = run.interview_average(), run.interview_is_fit()
    assert chosen is not None and average is not None and is_fit is not None
    name = chosen.candidate.name
    placeholder = chosen.is_placeholder
    who = "the new team member" if placeholder else _first_name(name)
    who_capitalised = who[:1].upper() + who[1:]
    start = hire_start_date()

    weakest = _weakest_spots(run)
    if weakest:
        onboarding = (
            f"Pair {who} with a senior teammate on the areas their Interview answers "
            f"were weakest: {'; '.join(weakest)}."
        )
    else:
        onboarding = (
            f"{who_capitalised}'s Interview answers scored 3 or more on every weak spot "
            "probed; check in on them at the end of the first week."
        )
    risks = []
    if placeholder:
        risks.append(
            "The Focus Role was filled by a Placeholder Candidate, because no one in the "
            "sample pool fits it: in practice, post the role and interview real Candidates "
            "with these questions."
        )
    if not is_fit:
        risks.append(
            f"The Interview average was {average:.1f} of 5, which is Not a fit; plan extra "
            "support for the first weeks."
        )
    risks.append(f"From the Candidate Finder: {_sentence(chosen.risk)}")

    hired_as = "hired as a stand-in for a real Candidate" if placeholder else "hired Candidate"
    return _Staffing(
        name=name,
        referred_to_as=who,
        focus_role_open=False,
        filled_how=f"{hired_as}, Interview average {average:.1f} of 5 ({fit_label(average)})",
        start_date=start,
        start_note=f"{who_capitalised if placeholder else name} starts in the Focus Role, "
        "one month from today.",
        onboarding=[onboarding],
        training=[],
        risks=risks,
        start_risk=f"{who_capitalised} starts on {format_day(start)}, one month from today, "
        "so work on the Focus Role waits until then.",
    )


def _compared_with_hiring(start: date) -> str:
    """How a Bench Member's start date compares with a hired Candidate's."""
    hire_start = hire_start_date()
    days = (hire_start - start).days
    if days > 0:
        when = f"{days} day{'s' if days != 1 else ''} sooner than hiring"
    elif days == 0:
        when = "the same day a hire would"
    else:
        when = f"{-days} day{'s' if days != -1 else ''} later than a hire, with no hiring needed"
    return f"{when} (a hired Candidate would start {format_day(hire_start)})"


def _bench_staffing(run: "Run") -> _Staffing:
    """The Focus Role filled by the matched Bench Member: a Strong Match, or a Close Match
    assigned with training."""
    match = run.bench_match
    assert match is not None and match.bench_member is not None
    member = match.bench_member
    # Worked out again now, in case the Run waited at the Bench Member gate past midnight.
    start = start_date(member)
    first_name = _first_name(member.name)
    trained = match.match_type == "close_match"

    if trained:
        filled_how = f"{member.title} from the Bench, Close Match, assigned with training"
        onboarding = (
            f"Start {first_name}'s training on the skill gap in the first week (see Training "
            "notes)."
        )
        training = [
            f"{gap}: a short course or pairing with a teammate who knows it, in "
            f"{first_name}'s first two weeks."
            for gap in match.skill_gaps
        ] + [
            f"Check {first_name}'s progress after two weeks, and plan extra support if the gap "
            "is still open."
        ]
        risks = [
            f"{first_name} has a skill gap ({', '.join(match.skill_gaps)}), so the first weeks "
            "will be slower while they train."
        ]
    else:
        filled_how = f"{member.title} from the Bench, Strong Match"
        onboarding = (
            f"{first_name} already knows how the company works; ask them to review the "
            "Technology Plan in their first week."
        )
        training, risks = [], []

    start_risk = None
    if start > date.today() + timedelta(days=1):
        start_risk = (
            f"{first_name} finishes their current project ({member.current_project}) first and "
            f"starts on {format_day(start)}, so work on the Focus Role waits until then."
        )
    return _Staffing(
        name=member.name,
        referred_to_as=first_name,
        focus_role_open=False,
        filled_how=filled_how,
        start_date=start,
        start_note=f"{member.name} starts in the Focus Role from the Bench, "
        f"{_compared_with_hiring(start)}.",
        onboarding=[onboarding],
        training=training,
        risks=risks,
        start_risk=start_risk,
    )


def _skipped_bench_member_note(run: "Run") -> str:
    """A risk note: the matched Bench Member the user passed over, and when they could have
    started."""
    match = run.bench_match
    assert match is not None and match.bench_member is not None
    member = match.bench_member
    if match.match_type == "strong_match":
        label, choice = "Strong Match", "look at Candidates instead"
    else:
        label, choice = "Close Match", "hire a Candidate instead of training them"
    start = start_date(member)
    return (
        f"{member.name} from the Bench was a {label} and could have started on "
        f"{format_day(start)}, {_compared_with_hiring(start)}; you chose to {choice}."
    )


def _open_staffing(run: "Run", plan: TechnologyPlan) -> _Staffing:
    """The Focus Role still open: the user ended the Run after one or more Interviews."""
    count = len(run.earlier_interviews) + 1
    left = run.candidates_not_interviewed()
    if left:
        names = ", ".join(f"{entry.candidate.name} (#{entry.rank})" for entry in left)
        next_step = f"Next, interview the ranked Candidates not yet seen: {names}."
    else:
        next_step = "Every ranked Candidate has been interviewed; post the role to find more."
    focus = plan.focus_planned_role()
    waiting = f" ({', '.join(focus.covers_needs)})" if focus.covers_needs else ""
    once_filled = (
        "Once someone fills the Focus Role, set up their access and a working "
        f"{plan.technology} development setup before day one, and start them on its work{waiting}."
    )
    return _Staffing(
        name="Still open",
        referred_to_as=None,
        focus_role_open=True,
        filled_how=f"no Candidate hired after {count} Interview{'s' if count != 1 else ''}",
        start_date=None,
        start_note="The Focus Role is still open. A Candidate hired later starts about one "
        "month after their offer.",
        onboarding=[next_step, once_filled],
        training=[],
        risks=[
            f"The Focus Role is still open, so its work{waiting} can't start until someone "
            "is hired."
        ],
        start_risk=None,
    )


def build_kickoff_summary(run: "Run") -> KickoffSummary:
    """The Kickoff Summary: the Focus Role filled from the Bench or by a hire, or still open
    because the user ended the Run."""
    # The plan with the Focus Role the user chose to staff.
    reading, plan = run.project_reading, run.technology_plan_for_chosen_role()
    assert reading is not None and plan is not None
    if run.focus_role_from_bench():
        staffing = _bench_staffing(run)
    elif run.interview_decision == "hire":
        staffing = _hire_staffing(run)
    else:
        staffing = _open_staffing(run, plan)
    is_open = staffing.focus_role_open
    focus = plan.focus_planned_role()

    if is_open:
        # Nobody starts yet: the notes are about filling the Focus Role.
        onboarding = staffing.onboarding
    else:
        who = staffing.referred_to_as
        assert who is not None  # set whenever someone fills the Focus Role
        onboarding = [
            f"Before day one, set up {who}'s access to the project and a working "
            f"{plan.technology} development setup.",
            f"Walk {who} through the Brief, the Technology Plan and who will fill the other roles.",
        ]
        if focus.covers_needs:
            onboarding.append(
                f"Start with the needs the Focus Role works on: {', '.join(focus.covers_needs)}."
            )
        onboarding += staffing.onboarding

    risks = []
    # Questions changed as the user asked are checked once, so their concerns are the new
    # set's, whatever happened to the first set.
    changed = run.question_change is not None and run.question_change.applied
    reviews = [
        ("Technology Plan", run.technology_plan_review, run.technology_plan_send_back),
        (
            "changed interview questions" if changed else "interview questions",
            run.interview_questions_review,
            None if changed else run.interview_questions_send_back,
        ),
    ]
    for subject, review, send_back in reviews:
        still_open = ", still open after one send-back" if send_back else ""
        for item in review.failed_items() if review else []:
            risks.append(
                f"Reviewer concern about the {subject}{still_open}: {_sentence(item.note)}"
            )
    risks += staffing.risks
    if run.skipped_bench_member():
        risks.append(_skipped_bench_member_note(run))
    choice = run.technology_choice()
    if isinstance(choice, TechnologyCheck):
        if not choice.makes_sense:
            risks.append(
                f"Tech Advisor concern about the chosen technology: {_sentence(choice.assessment)}"
            )
        label, points = "Risks of", choice.risks
    else:
        label, points = "Trade-offs of", choice.trade_offs if choice else []
    if points:
        joined = "; ".join(point.strip().rstrip(".") for point in points)
        risks.append(f"{label} {plan.technology}: {joined}.")
    # Everyone except the Focus Role's one seat (filled, or covered by the still-open risk).
    others = plan.team_size - 1
    if others > 0:
        risks.append(
            f"{others} more {'person is' if others == 1 else 'people are'} still to be staffed; "
            f"the timeline ({plan.duration}) depends on them joining soon."
        )
    if staffing.start_risk:
        risks.append(staffing.start_risk)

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
        focus_role_open=is_open,
        filled_by=staffing.name,
        filled_how=staffing.filled_how,
        interviews=_interview_lines(run) if run.earlier_interviews or is_open else [],
        start_date=staffing.start_date,
        start_note=staffing.start_note,
        onboarding_notes=onboarding,
        training_notes=staffing.training,
        risk_notes=risks,
    )
