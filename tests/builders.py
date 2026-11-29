"""Made-up agent outputs and Run states for tests. All people come from the sample data."""

from pydantic import BaseModel

from api.agents.bench_matcher import BenchMatch, MatchType, start_date
from api.agents.candidate_finder import PlaceholderProfile, RankedCandidate, _placeholder_entry
from api.agents.interviewer import InterviewQuestions
from api.agents.project_reader import ProjectReading
from api.agents.reviewer import ChecklistItem, InterviewQuestionsReview, TechnologyPlanReview
from api.agents.tech_advisor import (
    TechnologyCheck,
    TechnologyOption,
    TechnologyOptions,
    TechnologyPlan,
)
from api.domain_types import TechnologyStatus
from api.run_state import Run
from api.sample_data import bench_member_by_id, candidate_by_id

# A Bench Member who is free now (available since before the tests were written).
FREE_BENCH_MEMBER_ID = "bm-01"
CANDIDATE_IDS = ["cand-01", "cand-03", "cand-07"]


def reading(technology: TechnologyStatus = "open") -> ProjectReading:
    return ProjectReading.model_validate(
        {
            "summary": "A made-up grocery delivery app.",
            "needs": [
                {"name": "Online payments", "skills": ["Stripe"]},
                {"name": "Live tracking", "skills": ["Maps"]},
            ],
            "technology": {
                "status": technology,
                "chosen_technology": "React + Node.js" if technology == "chosen" else None,
                "reason": "Made-up reason.",
            },
        }
    )


def option(name: str = "React Native + Node.js") -> TechnologyOption:
    return TechnologyOption(
        name=name, summary="s", why="w", trade_offs=["Slower start-up.", "Smaller pool."]
    )


def options() -> TechnologyOptions:
    return TechnologyOptions(options=[option(), option("Flutter + Firebase")])


def technology_check() -> TechnologyCheck:
    return TechnologyCheck(
        technology="React + Node.js",
        makes_sense=True,
        assessment="It suits the project.",
        risks=["Payments need care.", "Maps add cost."],
    )


def technology_plan(focus_role: str = "Backend developer") -> TechnologyPlan:
    return TechnologyPlan.model_validate(
        {
            "technology": "React Native + Node.js",
            "duration": "about 4 months",
            "roles": [
                {
                    "title": "Backend developer",
                    "count": 2,
                    "skills": ["Node.js", "PostgreSQL"],
                    "covers_needs": ["Online payments"],
                },
                {
                    "title": "Mobile developer",
                    "count": 1,
                    "skills": ["React Native"],
                    "covers_needs": ["Live tracking"],
                },
            ],
            "focus_role": focus_role,
            "focus_role_reason": "Everything depends on the backend.",
        }
    )


def _items(*passed: bool) -> list[ChecklistItem]:
    passed = passed or (True, True, True)
    return [
        ChecklistItem(label=f"Item {index}", passed=ok, note=f"Note {index}.")
        for index, ok in enumerate(passed)
    ]


def technology_plan_review(*passed: bool) -> TechnologyPlanReview:
    """A Reviewer checklist with one item per `passed`; all three pass by default."""
    return TechnologyPlanReview(items=_items(*passed))


def questions_review(*passed: bool) -> InterviewQuestionsReview:
    """A Reviewer checklist with one item per `passed`; all three pass by default."""
    return InterviewQuestionsReview(items=_items(*passed))


def bench_match(match_type: MatchType = "no_match") -> BenchMatch:
    if match_type == "no_match":
        return BenchMatch(
            match_type="no_match",
            bench_member=None,
            start_date=None,
            reasoning="Nobody fits.",
            skill_gaps=[],
        )
    member = bench_member_by_id(FREE_BENCH_MEMBER_ID)
    assert member is not None
    return BenchMatch(
        match_type=match_type,
        bench_member=member,
        start_date=start_date(member),
        reasoning="Fits the role.",
        skill_gaps=["Node.js"] if match_type == "close_match" else [],
    )


def ranked(placeholder: bool = False) -> list[RankedCandidate]:
    entries: list[RankedCandidate] = []
    for rank, candidate_id in enumerate(CANDIDATE_IDS, start=1):
        candidate = candidate_by_id(candidate_id)
        assert candidate is not None
        entries.append(
            RankedCandidate(
                rank=rank,
                candidate=candidate,
                ranking_level="partial" if placeholder else "good",
                strength="Strong backend work.",
                risk="Little payments work.",
            )
        )
    if placeholder:
        entries.append(_placeholder_entry(placeholder_profile(), rank=len(entries) + 1))
    return entries


def placeholder_profile() -> PlaceholderProfile:
    return PlaceholderProfile.model_validate(
        {
            "headline": "Salesforce developer (Apex)",
            "years_experience": 5,
            "skills": [
                {"name": "Apex", "level": "expert"},
                {"name": "SOQL", "level": "expert"},
                {"name": "Salesforce CPQ", "level": "basic"},
            ],
            "experience_summary": "Built custom Salesforce apps. Integrated billing systems.",
            "strength": "Deep Apex.",
            "risk": "Only basic CPQ.",
        }
    )


def questions() -> InterviewQuestions:
    return InterviewQuestions.model_validate(
        {
            "weak_spots": ["Payments", "Offline sync"],
            "questions": [
                {
                    "question": f"Question {index}?",
                    "weak_spot": "Payments" if index < 5 else "Offline sync",
                    "sample_answer": "A good answer covers the basics.",
                }
                for index in range(10)
            ],
        }
    )


def finished_interview(candidate_id: str, score: int = 2, answers: int = 10) -> dict[str, object]:
    """An earlier Interview, as the browser sends it after "Interview another Candidate"."""
    return {
        "candidate_id": candidate_id,
        "interview_questions": questions().model_dump(),
        "interview_scores": [score] * answers,
    }


def _plain(value: object) -> object:
    """Models as plain data, so a Run can be built from models, data or a mix."""
    if isinstance(value, BaseModel):
        return value.model_dump()
    if isinstance(value, list):
        return [_plain(item) for item in value]
    return value


def run(**fields: object) -> Run:
    """A Run with the given fields set; values may be models or plain data."""
    data: dict[str, object] = {"brief": {"text": "A made-up Brief."}}
    data.update({name: _plain(value) for name, value in fields.items()})
    return Run.model_validate(data)


def run_until(stage: str, **overrides: object) -> Run:
    """A technology-open Run filled in up to `stage`, plus `overrides`."""
    stages: list[tuple[str, object]] = [
        ("project_reading", reading()),
        ("technology_options", options()),
        ("picked_option", option()),
        ("technology_plan", technology_plan()),
        ("technology_plan_review", technology_plan_review()),
        ("chosen_role", "Backend developer"),
        ("bench_match", bench_match()),
        ("ranked_candidates", ranked()),
        ("candidate_to_interview", CANDIDATE_IDS[0]),
        ("interview_questions", questions()),
        ("interview_questions_review", questions_review()),
        ("interview_scores", [4] * 10),
    ]
    fields: dict[str, object] = {}
    for name, value in stages:
        fields[name] = value
        if name == stage:
            break
    else:
        raise ValueError(f"unknown stage {stage}")
    fields.update(overrides)
    return run(**fields)
