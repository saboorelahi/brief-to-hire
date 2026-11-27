"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from pydantic import BaseModel, Field

from api.agents.bench_matcher import BenchMatch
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
