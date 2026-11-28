"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from typing import Annotated, Literal, Self

from pydantic import BaseModel, Field, model_validator

from api.agents.bench_matcher import BenchMatch
from api.agents.candidate_finder import RankedCandidate
from api.agents.interviewer import FIT_THRESHOLD, InterviewQuestions
from api.agents.project_reader import ProjectReading
from api.agents.reviewer import InterviewQuestionsReview, TechnologyPlanReview
from api.agents.tech_advisor import (
    TechnologyCheck,
    TechnologyOption,
    TechnologyOptions,
    TechnologyPlan,
)
from api.kickoff_summary import KickoffSummary

BRIEF_MAX_CHARS = 20_000

# The user's 1-5 score for one interview answer; the app never grades answers.
InterviewScore = Annotated[int, Field(ge=1, le=5)]

# Human Gate: what the user decided about a Close Match.
CloseMatchDecision = Literal["assign_and_train", "hire_instead"]

# Human Gate: what the user decided after an Interview. Interviewing another Candidate isn't a
# decision here: the browser moves the Interview into `earlier_interviews` and clears it.
InterviewDecision = Literal["hire", "end_run"]


class Brief(BaseModel):
    text: str = Field(min_length=1, max_length=BRIEF_MAX_CHARS)


class EarlierInterview(BaseModel):
    """A finished Interview whose Candidate wasn't hired: the user went on to interview another."""

    candidate_id: str
    interview_questions: InterviewQuestions
    # Every answer scored, in question order.
    interview_scores: list[InterviewScore]

    def average(self) -> float:
        return sum(self.interview_scores) / len(self.interview_scores)

    @model_validator(mode="after")
    def one_score_per_question(self) -> Self:
        if len(self.interview_scores) != len(self.interview_questions.questions):
            raise ValueError("an earlier Interview needs a score for every question")
        return self


class Run(BaseModel):
    brief: Brief
    project_reading: ProjectReading | None = None
    technology_options: TechnologyOptions | None = None
    # Human Gate: the option the user picked (whole, so a later ticket can let them edit it).
    picked_option: TechnologyOption | None = None
    # Technology chosen by the client: the Tech Advisor's check of that choice.
    technology_check: TechnologyCheck | None = None
    technology_plan: TechnologyPlan | None = None
    technology_plan_review: TechnologyPlanReview | None = None
    # The Reviewer's failed check that sent the Technology Plan back to the Tech Advisor. Set
    # at most once: a second failed check doesn't send it back again (§5.3).
    technology_plan_send_back: TechnologyPlanReview | None = None
    bench_match: BenchMatch | None = None
    close_match_decision: CloseMatchDecision | None = None
    ranked_candidates: list[RankedCandidate] | None = None
    # Interviews finished before the current one, oldest first.
    earlier_interviews: list[EarlierInterview] = []
    # Human Gate: the id of the Candidate the user chose to interview.
    candidate_to_interview: str | None = None
    interview_questions: InterviewQuestions | None = None
    interview_questions_review: InterviewQuestionsReview | None = None
    # The Reviewer's failed check that sent the questions back to the Interviewer, at most once.
    interview_questions_send_back: InterviewQuestionsReview | None = None
    # Human Gate: the user's score for each question, in question order (None: not scored).
    interview_scores: list[InterviewScore | None] | None = None
    interview_decision: InterviewDecision | None = None
    kickoff_summary: KickoffSummary | None = None

    def technology_choice(self) -> TechnologyOption | TechnologyCheck | None:
        """The technology to plan with: the picked option when the technology was open, or
        the checked client choice when it was chosen."""
        if self.project_reading is None:
            return None
        if self.project_reading.technology.status == "chosen":
            return self.technology_check
        return self.picked_option

    def focus_role_from_bench(self) -> bool:
        """Whether a Bench Member fills the Focus Role: a Strong Match, or a Close Match the
        user chose to assign and train."""
        match = self.bench_match
        if match is None:
            return False
        return match.match_type == "strong_match" or (
            match.match_type == "close_match" and self.close_match_decision == "assign_and_train"
        )

    def ranked_candidate_to_interview(self) -> RankedCandidate | None:
        """The ranking entry of the Candidate chosen for the Interview, if any."""
        if self.candidate_to_interview is None:
            return None
        return self.ranked_candidate(self.candidate_to_interview)

    def ranked_candidate(self, candidate_id: str) -> RankedCandidate | None:
        return next(
            (entry for entry in self.ranked_candidates or [] if entry.candidate.id == candidate_id),
            None,
        )

    def candidates_not_interviewed(self) -> list[RankedCandidate]:
        """Ranked Candidates with no Interview yet, earlier or current, in rank order."""
        interviewed = {earlier.candidate_id for earlier in self.earlier_interviews}
        if self.candidate_to_interview:
            interviewed.add(self.candidate_to_interview)
        return [
            entry for entry in self.ranked_candidates or [] if entry.candidate.id not in interviewed
        ]

    def interview_average(self) -> float | None:
        """The average of the Interview scores, once every answer is scored."""
        scores = self.interview_scores
        if not scores or any(score is None for score in scores):
            return None
        return sum(score for score in scores if score is not None) / len(scores)

    def interview_is_fit(self) -> bool | None:
        """Whether the Interview is labelled Fit, once every answer is scored."""
        average = self.interview_average()
        return None if average is None else average >= FIT_THRESHOLD

    @model_validator(mode="after")
    def send_back_has_concerns(self) -> Self:
        for send_back in (self.technology_plan_send_back, self.interview_questions_send_back):
            if send_back is not None and not send_back.concerns():
                raise ValueError("a send-back needs at least one failed checklist item")
        return self

    @model_validator(mode="after")
    def placeholder_is_ranked_last(self) -> Self:
        ranked = self.ranked_candidates or []
        if any(entry.is_placeholder for entry in ranked[:-1]):
            raise ValueError("the Placeholder Candidate is always ranked last")
        return self

    @model_validator(mode="after")
    def earlier_interviews_are_distinct_ranked_candidates(self) -> Self:
        ids = [earlier.candidate_id for earlier in self.earlier_interviews]
        if len(set(ids)) != len(ids):
            raise ValueError("each Candidate is interviewed at most once")
        if any(self.ranked_candidate(candidate_id) is None for candidate_id in ids):
            raise ValueError("earlier Interviews must be with ranked Candidates")
        if self.candidate_to_interview in ids:
            raise ValueError("candidate_to_interview has already been interviewed")
        if ids and self.candidate_to_interview is None and not self.candidates_not_interviewed():
            raise ValueError("every ranked Candidate has already been interviewed")
        return self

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

    @model_validator(mode="after")
    def close_match_decision_needs_a_close_match(self) -> Self:
        if self.close_match_decision is not None and (
            self.bench_match is None or self.bench_match.match_type != "close_match"
        ):
            raise ValueError("close_match_decision is only for a Close Match")
        return self

    @model_validator(mode="after")
    def decide_after_a_scored_interview(self) -> Self:
        if self.interview_decision is not None and (
            self.interview_questions_review is None or self.interview_average() is None
        ):
            raise ValueError(
                "Hire or End the Run needs a reviewed Interview with every answer scored"
            )
        return self
