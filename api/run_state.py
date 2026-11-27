"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from typing import Self

from pydantic import BaseModel, Field, model_validator

from api.agents.bench_matcher import BenchMatch
from api.agents.candidate_finder import RankedCandidate
from api.agents.project_reader import ProjectReading
from api.agents.reviewer import TechnologyPlanReview
from api.agents.tech_advisor import TechnologyOption, TechnologyOptions, TechnologyPlan

BRIEF_MAX_CHARS = 20_000


class Brief(BaseModel):
    text: str = Field(min_length=1, max_length=BRIEF_MAX_CHARS)


class Run(BaseModel):
    brief: Brief
    project_reading: ProjectReading | None = None
    technology_options: TechnologyOptions | None = None
    # Human Gate: the option the user picked (whole, so a later ticket can let them edit it).
    picked_option: TechnologyOption | None = None
    technology_plan: TechnologyPlan | None = None
    technology_plan_review: TechnologyPlanReview | None = None
    bench_match: BenchMatch | None = None
    ranked_candidates: list[RankedCandidate] | None = None
    # Human Gate: the id of the Candidate the user chose to interview.
    candidate_to_interview: str | None = None

    @model_validator(mode="after")
    def chosen_candidate_is_ranked(self) -> Self:
        if self.candidate_to_interview is None:
            return self
        ranked_ids = {entry.candidate.id for entry in self.ranked_candidates or []}
        if self.candidate_to_interview not in ranked_ids:
            raise ValueError("candidate_to_interview must be one of the ranked Candidates")
        return self
