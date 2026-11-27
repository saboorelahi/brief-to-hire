"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from typing import Annotated, Self

from pydantic import BaseModel, Field, model_validator

from api.agents.bench_matcher import BenchMatch
from api.agents.candidate_finder import RankedCandidate
from api.agents.interviewer import InterviewQuestions
from api.agents.project_reader import ProjectReading
from api.agents.reviewer import InterviewQuestionsReview, TechnologyPlanReview
from api.agents.tech_advisor import TechnologyOption, TechnologyOptions, TechnologyPlan

BRIEF_MAX_CHARS = 20_000

# The user's 1-5 score for one interview answer; the app never grades answers.
InterviewScore = Annotated[int, Field(ge=1, le=5)]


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
    interview_questions: InterviewQuestions | None = None
    interview_questions_review: InterviewQuestionsReview | None = None
    # Human Gate: the user's score for each question, in question order (None: not scored).
    interview_scores: list[InterviewScore | None] | None = None

    def ranked_candidate_to_interview(self) -> RankedCandidate | None:
        """The ranking entry of the Candidate chosen for the Interview, if any."""
        return next(
            (
                entry
                for entry in self.ranked_candidates or []
                if entry.candidate.id == self.candidate_to_interview
            ),
            None,
        )

    @model_validator(mode="after")
    def chosen_candidate_is_ranked(self) -> Self:
        if self.candidate_to_interview is None:
            return self
        if self.ranked_candidate_to_interview() is None:
            raise ValueError("candidate_to_interview must be one of the ranked Candidates")
        return self

    @model_validator(mode="after")
    def one_score_per_question(self) -> Self:
        if self.interview_scores is None:
            return self
        question_count = len(self.interview_questions.questions) if self.interview_questions else 0
        if len(self.interview_scores) != question_count:
            raise ValueError("interview_scores must have one entry per interview question")
        return self
