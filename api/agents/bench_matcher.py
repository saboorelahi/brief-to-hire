"""Bench Matcher: searches the Bench for the Focus Role and reports a Strong, Close or No Match."""

import re
from datetime import date, timedelta
from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator
from pydantic_ai import Agent, RunContext

from api.agents.tech_advisor import TechnologyPlan
from api.llm_call import call_agent
from api.prompt_blocks import data_block
from api.sample_data import BenchMember, bench_member_by_id, load_bench
from api.tool_steps import ToolStep, ToolStepSink

MODEL_ENV_VAR = "BENCH_MATCHER_MODEL"
MAX_SEARCH_HITS = 6
# A Bench Member free within this many days can be matched; a hire takes about a month.
AVAILABILITY_WINDOW_DAYS = 30

MatchType = Literal["strong_match", "close_match", "no_match"]

_ROLE = """\
You are the Bench Matcher in a team of agents that staffs software projects. The Bench is
the company's own people who are free to join a new project. You search it with the
search_bench tool and decide honestly whether anyone can fill the Focus Role. Prefer No
Match over stretching a weak fit. Bench Members are never interviewed, so never suggest
interviewing one; a Close Match is closed with training instead. Write in plain words.
"""

bench_matcher = Agent(deps_type=ToolStepSink, instructions=_ROLE, name="Bench Matcher")


def _tomorrow() -> date:
    return date.today() + timedelta(days=1)


def start_date(member: BenchMember) -> date:
    """The day a Bench Member would start: tomorrow, or the day they are free if later."""
    return max(_tomorrow(), member.available_from)


def can_start_in_window(member: BenchMember) -> bool:
    return member.available_from <= date.today() + timedelta(days=AVAILABILITY_WINDOW_DAYS)


# --- Tool: search the Bench ----------------------------------------------------------------


class BenchSearchHit(BaseModel):
    bench_member: BenchMember
    matched_skills: list[str]
    start_date: date
    can_start_within_30_days: bool


class BenchSearchResult(BaseModel):
    summary: str
    hits: list[BenchSearchHit]


def _words(text: str) -> set[str]:
    """Lower-case words, split on spaces and dots, without a "js" word: "Node.js" -> {"node"},
    "ASP.NET Core" -> {"asp", "net", "core"}, "C++" -> {"c++"}."""
    words = set(re.split(r"[\s/,().-]+", text.lower()))
    return {re.sub(r"[^a-z0-9#+]", "", word) for word in words} - {"", "js"}


def _matches(keyword: str, skill_name: str) -> bool:
    """True when every word of `keyword` is in `skill_name`: "Django" finds "Django REST
    Framework", but "React Native" doesn't find "React" and "SQL" doesn't find "PostgreSQL"."""
    keyword_words = _words(keyword)
    return bool(keyword_words) and keyword_words <= _words(skill_name)


def search_bench_members(skills: list[str]) -> BenchSearchResult:
    """Bench Members with any of `skills`: those who can start within 30 days first, then by
    matching skills, then by who can start sooner."""
    hits = []
    for member in load_bench():
        matched = [s.name for s in member.skills if any(_matches(k, s.name) for k in skills)]
        if matched:
            hits.append(
                BenchSearchHit(
                    bench_member=member,
                    matched_skills=matched,
                    start_date=start_date(member),
                    can_start_within_30_days=can_start_in_window(member),
                )
            )
    # People who can start in time first, so busy ones never crowd them out of the capped list.
    hits.sort(
        key=lambda hit: (
            not hit.can_start_within_30_days,
            -len(hit.matched_skills),
            hit.start_date,
        )
    )
    hits = hits[:MAX_SEARCH_HITS]
    if not hits:
        summary = "No Bench Member has any of these skills"
    else:
        summary = f"{len(hits)} found: " + "; ".join(_describe_hit(hit) for hit in hits)
    return BenchSearchResult(summary=summary, hits=hits)


def _describe_hit(hit: BenchSearchHit) -> str:
    member = hit.bench_member
    if hit.start_date == _tomorrow():
        availability = "free now"
    elif hit.can_start_within_30_days:
        availability = f"free from {member.available_from:%d %b %Y}"
    else:
        availability = f"busy until {member.available_from:%d %b %Y}, too late"
    return f"{member.name} ({', '.join(hit.matched_skills)}; {availability})"


@bench_matcher.tool
def search_bench(ctx: RunContext[ToolStepSink | None], skills: list[str]) -> BenchSearchResult:
    """Search the Bench for people with any of the given skills. Use short technology or
    skill names of 1 to 3 words, e.g. ["React Native", "Node.js", "PostgreSQL"]. Returns
    matching Bench Members, the skills that matched, the day each could start, and whether
    that is within the next 30 days."""
    if ctx.deps:
        ctx.deps(ToolStep(tool="search_bench", phase="call", detail=f"skills: {', '.join(skills)}"))
    result = search_bench_members(skills)
    if ctx.deps:
        ctx.deps(ToolStep(tool="search_bench", phase="result", detail=result.summary))
    return result


# --- Task: match the Focus Role --------------------------------------------------------------


class BenchMatchDecision(BaseModel):
    """The model's decision; code then attaches the full Bench Member."""

    match_type: MatchType = Field(
        description="strong_match: has the Focus Role's core skills at working or expert "
        "level. close_match: has most core skills but lacks one or two that training could "
        "cover. no_match: nobody available fits."
    )
    bench_member_id: str | None = Field(
        description="The id of the matched Bench Member from search_bench results; "
        "null for no_match."
    )
    reasoning: str = Field(
        description="At most two plain sentences about who fits and why, or why nobody "
        "does. Don't describe the searches."
    )
    skill_gaps: list[str] = Field(
        description="For close_match, the skills the Bench Member lacks; otherwise empty."
    )

    @model_validator(mode="after")
    def member_fits_match_type(self) -> Self:
        if self.match_type == "no_match":
            if self.bench_member_id is not None:
                raise ValueError("bench_member_id must be null for no_match")
            return self
        member = bench_member_by_id(self.bench_member_id or "")
        if member is None:
            raise ValueError("bench_member_id must be the id of a Bench Member on the Bench")
        if not can_start_in_window(member):
            raise ValueError(
                f"{member.name} isn't free within {AVAILABILITY_WINDOW_DAYS} days, "
                "so cannot be a match"
            )
        if self.match_type == "close_match" and not self.skill_gaps:
            raise ValueError("a close_match must list the skill gaps")
        if self.match_type == "strong_match" and self.skill_gaps:
            raise ValueError("a strong_match has no skill gaps; use close_match if it has any")
        return self


class BenchMatch(BaseModel):
    """The Bench Matcher's result for the Focus Role."""

    match_type: MatchType
    bench_member: BenchMember | None
    # The day the Bench Member starts: tomorrow, or the day they are free.
    start_date: date | None
    reasoning: str
    skill_gaps: list[str]


_MATCH_INSTRUCTIONS = """\
Find out whether anyone on the Bench can fill the Focus Role in this Technology Plan.
Search with search_bench using the role's key technologies and skills; search up to three
times with different keywords if the first search finds nobody suitable. Only Bench Members
who can start within the next 30 days can be matched; when two fit about equally well,
prefer the one who can start sooner. Then decide Strong Match, Close Match or No Match.
In the reasoning, talk about the people and their skills, not about the searches you ran.
"""


async def match_focus_role(
    technology_plan: TechnologyPlan, on_tool_step: ToolStepSink | None = None
) -> BenchMatch:
    """Task: search the Bench for the Focus Role and decide the match."""
    focus = next(role for role in technology_plan.roles if role.title == technology_plan.focus_role)
    prompt = "\n\n".join(
        [
            f"Focus Role: {focus.title}",
            data_block("focus_role", focus),
            f"Technology: {technology_plan.technology}",
        ]
    )
    decision = await call_agent(
        bench_matcher,
        prompt,
        task_instructions=_MATCH_INSTRUCTIONS,
        output_type=BenchMatchDecision,
        model_env_var=MODEL_ENV_VAR,
        retries=2,
        on_tool_step=on_tool_step,
    )
    member = bench_member_by_id(decision.bench_member_id) if decision.bench_member_id else None
    return BenchMatch(
        match_type=decision.match_type,
        bench_member=member,
        start_date=start_date(member) if member else None,
        reasoning=decision.reasoning,
        skill_gaps=decision.skill_gaps,
    )


_MATCH_LABELS: dict[MatchType, str] = {
    "strong_match": "Strong Match",
    "close_match": "Close Match",
    "no_match": "No Match",
}


def describe_bench_match(bench_match: BenchMatch) -> str:
    label = _MATCH_LABELS[bench_match.match_type]
    member = bench_match.bench_member
    if member is None or bench_match.start_date is None:
        return f"{label}: {bench_match.reasoning}"
    starts = (
        "starts tomorrow"
        if bench_match.start_date == _tomorrow()
        else f"starts {bench_match.start_date:%d %b %Y}"
    )
    return f"{label}: {member.name}, {starts}. {bench_match.reasoning}"
