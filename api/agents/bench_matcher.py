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


# --- Tool: search the Bench ----------------------------------------------------------------


class BenchSearchHit(BaseModel):
    bench_member: BenchMember
    matched_skills: list[str]
    available_by_tomorrow: bool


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
    """Bench Members with any of `skills`, most matching skills first."""
    tomorrow = _tomorrow()
    hits = []
    for member in load_bench():
        matched = [s.name for s in member.skills if any(_matches(k, s.name) for k in skills)]
        if matched:
            hits.append(
                BenchSearchHit(
                    bench_member=member,
                    matched_skills=matched,
                    available_by_tomorrow=member.available_from <= tomorrow,
                )
            )
    # Available people first, so busy ones never crowd them out of the capped list.
    hits.sort(key=lambda hit: (not hit.available_by_tomorrow, -len(hit.matched_skills)))
    hits = hits[:MAX_SEARCH_HITS]
    if not hits:
        summary = "No Bench Member has any of these skills"
    else:
        summary = f"{len(hits)} found: " + "; ".join(_describe_hit(hit) for hit in hits)
    return BenchSearchResult(summary=summary, hits=hits)


def _describe_hit(hit: BenchSearchHit) -> str:
    member = hit.bench_member
    availability = (
        "available" if hit.available_by_tomorrow else f"busy until {member.available_from:%d %b %Y}"
    )
    return f"{member.name} ({', '.join(hit.matched_skills)}; {availability})"


@bench_matcher.tool
def search_bench(ctx: RunContext[ToolStepSink | None], skills: list[str]) -> BenchSearchResult:
    """Search the Bench for people with any of the given skills. Use short technology or
    skill names of 1 to 3 words, e.g. ["React Native", "Node.js", "PostgreSQL"]. Returns
    matching Bench Members, the skills that matched, and whether each is available by
    tomorrow."""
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
        if member.available_from > _tomorrow():
            raise ValueError(f"{member.name} is not available by tomorrow, so cannot be a match")
        if self.match_type == "close_match" and not self.skill_gaps:
            raise ValueError("a close_match must list the skill gaps")
        if self.match_type == "strong_match" and self.skill_gaps:
            raise ValueError("a strong_match has no skill gaps; use close_match if it has any")
        return self


class BenchMatch(BaseModel):
    """The Bench Matcher's result for the Focus Role."""

    match_type: MatchType
    bench_member: BenchMember | None
    reasoning: str
    skill_gaps: list[str]


_MATCH_INSTRUCTIONS = """\
Find out whether anyone on the Bench can fill the Focus Role in this Technology Plan.
Search with search_bench using the role's key technologies and skills; search up to three
times with different keywords if the first search finds nobody suitable. Only Bench Members
available by tomorrow can be matched. Then decide Strong Match, Close Match or No Match.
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
    if bench_match.bench_member is None:
        return f"{label}: {bench_match.reasoning}"
    return f"{label}: {bench_match.bench_member.name}. {bench_match.reasoning}"
