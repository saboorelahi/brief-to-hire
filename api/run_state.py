"""The Run state: held by the browser and sent whole with each request (ADR 0001)."""

from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from api.agents.bench_matcher import BenchMatch
from api.agents.candidate_finder import RankedCandidate
from api.agents.interviewer import FIT_THRESHOLD, InterviewQuestions, QuestionChange
from api.agents.project_reader import FollowUp, ProjectReading
from api.agents.reviewer import InterviewQuestionsReview, TechnologyPlanReview
from api.agents.tech_advisor import (
    MAX_TECHNOLOGY_QUESTIONS,
    OwnTechnologyOption,
    TechnologyCheck,
    TechnologyOption,
    TechnologyOptions,
    TechnologyPlan,
    TechnologyQuestion,
)
from api.kickoff_summary import KickoffSummary

BRIEF_MAX_CHARS = 20_000

# The user's 1-5 score for one interview answer; the app never grades answers.
InterviewScore = Annotated[int, Field(ge=1, le=5)]

# Human Gate: what the user decided about a matched Bench Member (Strong or Close Match):
# assign them (and train them, for a Close Match), or look at Candidates instead.
BenchMemberDecision = Literal["assign", "look_at_candidates"]

# Human Gate: what the user decided after an Interview. Interviewing another Candidate isn't a
# decision here: the browser moves the Interview into `earlier_interviews` and clears it.
InterviewDecision = Literal["hire", "end_run"]


class Brief(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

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
    # Human Gate: the Project Reader's one question about a thin Brief, and the answer.
    follow_up: FollowUp | None = None
    project_reading: ProjectReading | None = None
    technology_options: TechnologyOptions | None = None
    # Human Gate: the user's questions about the options (at most 3); only the last may still
    # wait for the Tech Advisor's answer.
    technology_questions: list[TechnologyQuestion] = []
    # Human Gate: the option the user picked as it is...
    picked_option: TechnologyOption | None = None
    # ...or one they edited or wrote, which the Tech Advisor checks before planning.
    own_option: OwnTechnologyOption | None = None
    # The Tech Advisor's check of the client's chosen technology, or of the user's own option.
    technology_check: TechnologyCheck | None = None
    technology_plan: TechnologyPlan | None = None
    technology_plan_review: TechnologyPlanReview | None = None
    # The Reviewer's failed check that sent the Technology Plan back to the Tech Advisor. Set
    # at most once: a second failed check doesn't send it back again (§5.3).
    technology_plan_send_back: TechnologyPlanReview | None = None
    # Human Gate: the role of the Technology Plan the user chose to staff (the Focus Role). The
    # Tech Advisor's recommendation stays in technology_plan.focus_role.
    chosen_role: str | None = None
    bench_match: BenchMatch | None = None
    bench_member_decision: BenchMemberDecision | None = None
    ranked_candidates: list[RankedCandidate] | None = None
    # Interviews finished before the current one, oldest first.
    earlier_interviews: list[EarlierInterview] = []
    # Human Gate: the id of the Candidate the user chose to interview.
    candidate_to_interview: str | None = None
    interview_questions: InterviewQuestions | None = None
    interview_questions_review: InterviewQuestionsReview | None = None
    # The Reviewer's failed check that sent the questions back to the Interviewer, at most once.
    interview_questions_send_back: InterviewQuestionsReview | None = None
    # Human Gate: the user asked the Interviewer to change this Candidate's questions, before
    # scoring. At most once per Candidate: cleared with the Interview.
    question_change: QuestionChange | None = None
    # Set by the server once the Interviewer has changed the questions as asked; the Reviewer
    # then checks the new set. It stays set when the browser sends a new question_change, so a
    # second request for the same Candidate is never applied. Cleared with the Interview.
    questions_changed: bool = False
    # Human Gate: the user's score for each question, in question order (None: not scored).
    interview_scores: list[InterviewScore | None] | None = None
    interview_decision: InterviewDecision | None = None
    kickoff_summary: KickoffSummary | None = None

    def technology_choice(self) -> TechnologyOption | TechnologyCheck | None:
        """The technology to plan with: the picked option as it is, or the checked choice
        (the client's, or the user's own option)."""
        if self.project_reading is None:
            return None
        if self.project_reading.technology.status == "chosen" or self.own_option is not None:
            return self.technology_check
        return self.picked_option

    def brief_for_agents(self) -> str:
        """The Brief as the agents after the Project Reader read it: with the follow-up
        question and the user's answer, when the Brief was too thin."""
        follow_up = self.follow_up
        if follow_up is None or follow_up.answer is None:
            return self.brief.text
        return (
            f"{self.brief.text}\n\nThe Project Reader asked: {follow_up.question}\n"
            f"The user answered: {follow_up.answer}"
        )

    def technology_plan_for_chosen_role(self) -> TechnologyPlan | None:
        """The Technology Plan with the Focus Role the user chose: what the Bench Matcher,
        Candidate Finder, Interviewer, Reviewer and Kickoff Summary staff. None until a role
        is chosen."""
        plan = self.technology_plan
        if plan is None or self.chosen_role is None:
            return None
        if self.chosen_role == plan.focus_role:
            return plan
        reason = "The user chose to staff this role instead of the recommended Focus Role."
        return plan.model_copy(update={"focus_role": self.chosen_role, "focus_role_reason": reason})

    def unanswered_technology_question(self) -> TechnologyQuestion | None:
        last = self.technology_questions[-1] if self.technology_questions else None
        return last if last is not None and last.answer is None else None

    def has_bench_member_match(self) -> bool:
        """Whether the Bench Matcher found a Strong or Close Match."""
        return self.bench_match is not None and self.bench_match.match_type != "no_match"

    def focus_role_from_bench(self) -> bool:
        """Whether a Bench Member fills the Focus Role: the user assigned the Strong or Close
        Match."""
        return self.has_bench_member_match() and self.bench_member_decision == "assign"

    def skipped_bench_member(self) -> bool:
        """Whether the user passed over a matched Bench Member to look at Candidates."""
        return self.has_bench_member_match() and self.bench_member_decision == "look_at_candidates"

    def ranked_candidate_to_interview(self) -> RankedCandidate | None:
        """The ranking entry of the Candidate chosen for the Interview, if any."""
        if self.candidate_to_interview is None:
            return None
        return self.ranked_candidate(self.candidate_to_interview)

    def question_change_to_apply(self) -> QuestionChange | None:
        """The user's request for different questions, while the Interviewer hasn't applied
        it. None once the questions were changed: one change per Candidate."""
        return None if self.questions_changed else self.question_change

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
    def follow_up_only_before_the_reading(self) -> Self:
        if self.follow_up is not None and self.follow_up.answer is None and self.project_reading:
            raise ValueError("the follow-up question must be answered before the reading")
        return self

    @model_validator(mode="after")
    def at_most_three_questions_before_choosing(self) -> Self:
        questions = self.technology_questions
        if len(questions) > MAX_TECHNOLOGY_QUESTIONS:
            raise ValueError(f"at most {MAX_TECHNOLOGY_QUESTIONS} questions about the options")
        if any(question.answer is None for question in questions[:-1]):
            raise ValueError("only the last question may still be waiting for its answer")
        if questions and self.technology_options is None:
            raise ValueError("questions are about the technology options")
        chosen = self.picked_option is not None or self.own_option is not None
        if self.unanswered_technology_question() is not None and chosen:
            raise ValueError("ask questions before picking an option")
        return self

    @model_validator(mode="after")
    def bench_search_needs_a_planned_technology(self) -> Self:
        # Once the Bench Matcher has run, the technology can't change (only a New Run can).
        if self.bench_match is not None and (
            self.technology_plan is None or self.technology_choice() is None
        ):
            raise ValueError("the Bench is searched for a Technology Plan and its technology")
        if self.bench_match is not None and self.chosen_role is None:
            raise ValueError("the Bench is searched for the role the user chose")
        return self

    @model_validator(mode="after")
    def chosen_role_is_a_planned_role(self) -> Self:
        if self.chosen_role is None:
            return self
        review = self.technology_plan_review
        check_settled = review is not None and (
            not review.failed_items() or self.technology_plan_send_back is not None
        )
        if self.technology_plan is None or not check_settled:
            raise ValueError("a role is chosen from a checked Technology Plan")
        titles = [role.title for role in self.technology_plan.roles]
        if self.chosen_role not in titles:
            raise ValueError(f"chosen_role must be one of the Technology Plan's roles: {titles}")
        return self

    @model_validator(mode="after")
    def one_technology_choice(self) -> Self:
        if self.picked_option is not None and self.own_option is not None:
            raise ValueError("pick an option, or use your own, not both")
        if self.own_option is not None and self.technology_options is None:
            raise ValueError("an own option is for when the technology was left open")
        return self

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
    def question_change_before_scoring(self) -> Self:
        if self.question_change is None:
            if self.questions_changed:
                raise ValueError("questions_changed needs the question change it applied")
            return self
        if self.interview_questions is None or self.candidate_to_interview is None:
            raise ValueError("a question change is for the current Interview")
        if self.question_change_to_apply() is None:
            return self
        review = self.interview_questions_review
        check_settled = review is not None and (
            not review.failed_items() or self.interview_questions_send_back is not None
        )
        if not check_settled:
            raise ValueError("ask for a change once the Reviewer has checked the questions")
        if any(score is not None for score in self.interview_scores or []):
            raise ValueError("ask for a change before any answer is scored")
        return self

    @model_validator(mode="after")
    def bench_member_decision_needs_a_match(self) -> Self:
        if self.bench_member_decision is not None and not self.has_bench_member_match():
            raise ValueError("bench_member_decision is only for a Strong or Close Match")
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
