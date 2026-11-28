"""Candidate Finder: searches the sample Candidates and ranks them for the Focus Role, and
writes a Placeholder Candidate when no sample Candidate fits it well.

Ranking uses only skills, experience and fit. The search tool hands the model anonymised
profiles (no names or locations), so personal details can't influence the ranking; code
attaches each Candidate's full profile afterwards.
"""

from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator
from pydantic_ai import Agent, RunContext

from api.agents.tech_advisor import TechnologyPlan, focus_role_prompt
from api.llm_call import call_agent
from api.sample_data import Candidate, Skill, candidate_by_id, load_candidates
from api.skill_search import matched_skills
from api.tool_steps import ToolStepSink, report_tool_step

MODEL_ENV_VAR = "CANDIDATE_FINDER_MODEL"
MAX_SEARCH_HITS = 8
MAX_RANKED = 5
PLACEHOLDER_ID = "placeholder"
PLACEHOLDER_NAME = "Placeholder Candidate"

# How well a Candidate's skills fit the Focus Role. Not the Interview's "Fit / Not a fit".
RankingLevel = Literal["strong", "good", "partial"]

_ROLE = """\
You are the Candidate Finder in a team of agents that staffs software projects. When no
Bench Member can fill the Focus Role, you search the sample Candidates with the
search_candidates tool and rank them for the role. You rank only on skills, experience and
fit: the profiles you see have no names or personal details, and you never guess them.
Write in plain words.
"""

candidate_finder = Agent(deps_type=ToolStepSink, instructions=_ROLE, name="Candidate Finder")


# --- Tool: search the Candidates ------------------------------------------------------------


class AnonymousProfile(BaseModel):
    """What the model sees of a Candidate: no name, no location."""

    candidate_id: str
    headline: str
    years_experience: int
    skills: list[Skill]
    experience_summary: str


class CandidateSearchHit(BaseModel):
    profile: AnonymousProfile
    matched_skills: list[str]


class CandidateSearchResult(BaseModel):
    summary: str
    hits: list[CandidateSearchHit]


def anonymous_profile(candidate: Candidate) -> AnonymousProfile:
    return AnonymousProfile(
        candidate_id=candidate.id,
        headline=candidate.headline,
        years_experience=candidate.years_experience,
        skills=candidate.skills,
        experience_summary=candidate.experience_summary,
    )


def search_candidate_profiles(skills: list[str]) -> CandidateSearchResult:
    """Anonymised Candidates with any of `skills`, most matching skills first."""
    hits = []
    for candidate in load_candidates():
        matched = matched_skills(candidate.skills, skills)
        if matched:
            hits.append(
                CandidateSearchHit(profile=anonymous_profile(candidate), matched_skills=matched)
            )
    hits.sort(key=lambda hit: -len(hit.matched_skills))
    hits = hits[:MAX_SEARCH_HITS]
    if not hits:
        summary = "No Candidate has any of these skills"
    else:
        summary = f"{len(hits)} found: " + "; ".join(_describe_hit(hit) for hit in hits)
    return CandidateSearchResult(summary=summary, hits=hits)


def _describe_hit(hit: CandidateSearchHit) -> str:
    profile = hit.profile
    return (
        f"{profile.candidate_id} ({', '.join(hit.matched_skills)}; {profile.years_experience} yrs)"
    )


@candidate_finder.tool
def search_candidates(
    ctx: RunContext[ToolStepSink | None], skills: list[str]
) -> CandidateSearchResult:
    """Search the sample Candidates for people with any of the given skills. Use short
    technology or skill names of 1 to 3 words, e.g. ["Node.js", "PostgreSQL"]. Returns
    anonymised profiles (no names or personal details) and the skills that matched."""
    report_tool_step(ctx.deps, "search_candidates", "call", f"skills: {', '.join(skills)}")
    result = search_candidate_profiles(skills)
    report_tool_step(ctx.deps, "search_candidates", "result", result.summary)
    return result


# --- Task: rank Candidates for the Focus Role -----------------------------------------------


class RankingEntry(BaseModel):
    candidate_id: str = Field(description="A candidate_id from the search_candidates results.")
    ranking_level: RankingLevel = Field(
        description="strong: has the role's core skills at working or expert level. good: "
        "most core skills, small gaps. partial: some relevant skills, clear gaps."
    )
    strength: str = Field(description="One short sentence: this Candidate's main strength.")
    risk: str = Field(description="One short sentence: this Candidate's main risk or gap.")


class PlaceholderProfile(BaseModel):
    """A stand-in Candidate written for the Focus Role when no sample Candidate fits it well."""

    headline: str = Field(
        description="The Focus Role as a short headline, e.g. 'Salesforce developer (Apex)'."
    )
    years_experience: int = Field(ge=1, le=15)
    skills: list[Skill] = Field(
        min_length=3,
        max_length=7,
        description="The Focus Role's main skills at working or expert level, plus exactly one "
        "relevant skill at basic level: the deliberate weak spot.",
    )
    experience_summary: str = Field(
        description="Two plain sentences of typical experience for this role; no name, "
        "company or other personal details."
    )
    strength: str = Field(description="One short sentence: this profile's main strength.")
    risk: str = Field(description="One short sentence: the deliberate weak spot.")

    @model_validator(mode="after")
    def one_weak_spot(self) -> Self:
        if sum(skill.level == "basic" for skill in self.skills) != 1:
            raise ValueError("exactly one skill must be at basic level: the deliberate weak spot")
        return self


class CandidateRankingDecision(BaseModel):
    """The model's ranking, best first; code then attaches each full profile."""

    ranking: list[RankingEntry] = Field(
        max_length=MAX_RANKED,
        description=f"Up to {MAX_RANKED} Candidates who fit the Focus Role at least "
        "partially, best first. Leave out anyone who doesn't fit at all; an empty list "
        "means nobody fits.",
    )
    placeholder: PlaceholderProfile | None = Field(
        description="Only when no Candidate in the ranking is strong or good: one Placeholder "
        "Candidate written for the Focus Role. Otherwise null."
    )

    @model_validator(mode="after")
    def placeholder_only_when_nothing_fits(self) -> Self:
        fits = any(entry.ranking_level in ("strong", "good") for entry in self.ranking)
        if fits and self.placeholder is not None:
            raise ValueError("a strong or good Candidate fits: set placeholder to null")
        if not fits and self.placeholder is None:
            raise ValueError("no Candidate is strong or good: write the placeholder")
        return self

    @model_validator(mode="after")
    def ids_exist_once(self) -> Self:
        ids = [entry.candidate_id for entry in self.ranking]
        if len(set(ids)) != len(ids):
            raise ValueError("each candidate_id may appear only once")
        unknown = [candidate_id for candidate_id in ids if candidate_by_id(candidate_id) is None]
        if unknown:
            raise ValueError(f"unknown candidate_id(s): {unknown}; use ids from the search")
        return self


class RankedCandidate(BaseModel):
    """One Candidate in the Candidate Finder's ranking, with the full profile."""

    rank: int
    candidate: Candidate
    # None for the Placeholder Candidate: it is written for the role, not ranked against it.
    ranking_level: RankingLevel | None
    strength: str
    risk: str
    # A stand-in written for the Focus Role, not a sample Candidate; always ranked last.
    is_placeholder: bool = False


_RANK_INSTRUCTIONS = """\
Find the best Candidates for the Focus Role in this Technology Plan. Search with
search_candidates using the role's key technologies and skills; search up to three times
with different keywords if needed. Then rank the Candidates who fit at least partially,
best first, each with one strength and one risk. Judge only skills, experience and fit.
If no Candidate is strong or good for the role, also write one Placeholder Candidate: a
realistic profile for this exact role, with one deliberate weak spot. It stands in for the
applicants a real job posting would attract.
"""


async def rank_candidates(
    technology_plan: TechnologyPlan, on_tool_step: ToolStepSink | None = None
) -> list[RankedCandidate]:
    """Task: search the Candidates and rank them for the Focus Role."""
    prompt = focus_role_prompt(technology_plan)
    decision = await call_agent(
        candidate_finder,
        prompt,
        task_instructions=_RANK_INSTRUCTIONS,
        output_type=CandidateRankingDecision,
        model_env_var=MODEL_ENV_VAR,
        retries=2,
        on_tool_step=on_tool_step,
    )
    ranked = []
    for rank, entry in enumerate(decision.ranking, start=1):
        candidate = candidate_by_id(entry.candidate_id)
        assert candidate is not None  # the validator checked every id
        ranked.append(
            RankedCandidate(
                rank=rank,
                candidate=candidate,
                ranking_level=entry.ranking_level,
                strength=entry.strength,
                risk=entry.risk,
            )
        )
    if decision.placeholder is not None:
        ranked.append(_placeholder_entry(decision.placeholder, rank=len(ranked) + 1))
    return ranked


def _placeholder_entry(profile: PlaceholderProfile, rank: int) -> RankedCandidate:
    """The Placeholder Candidate as the last entry in the ranking."""
    candidate = Candidate(
        id=PLACEHOLDER_ID,
        name=PLACEHOLDER_NAME,
        location="Not a real person",
        headline=profile.headline,
        years_experience=profile.years_experience,
        skills=profile.skills,
        experience_summary=profile.experience_summary,
    )
    return RankedCandidate(
        rank=rank,
        candidate=candidate,
        ranking_level=None,
        strength=profile.strength,
        risk=profile.risk,
        is_placeholder=True,
    )


def describe_ranking(ranked: list[RankedCandidate]) -> str:
    samples = [entry for entry in ranked if not entry.is_placeholder]
    wrote_placeholder = len(samples) < len(ranked)
    if not samples:
        if wrote_placeholder:
            return "No sample Candidate fits the Focus Role, so wrote a Placeholder Candidate"
        return "No sample Candidate fits the Focus Role"
    top = samples[0]
    described = (
        f"Ranked {len(samples)} Candidate{'s' if len(samples) != 1 else ''} on skills and fit; "
        f"top: {top.candidate.headline} ({top.ranking_level} on skills)"
    )
    if wrote_placeholder:
        described += "; none fits well, so added a Placeholder Candidate last"
    return described
