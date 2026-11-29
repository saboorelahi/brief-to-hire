"""The browser holds the Run state and sends it whole (ADR 0001), so the server checks it."""

from typing import Any

import pytest
from pydantic import ValidationError

from tests import builders as make


@pytest.mark.parametrize(
    ("stage", "overrides", "error"),
    [
        (
            "ranked_candidates",
            {"candidate_to_interview": "cand-99"},
            "one of the ranked Candidates",
        ),
        ("interview_questions", {"interview_scores": [4] * 9}, "one entry per interview question"),
        (
            "interview_questions",
            {"interview_scores": [4] * 10, "interview_decision": "hire"},
            "needs a reviewed Interview",
        ),
        (
            "interview_scores",
            {"interview_scores": [4] * 9 + [None], "interview_decision": "end_run"},
            "every answer scored",
        ),
        ("bench_match", {"close_match_decision": "hire_instead"}, "only for a Close Match"),
        (
            "technology_plan",
            {"technology_plan_send_back": make.technology_plan_review(True)},
            "at least one failed checklist item",
        ),
        (
            "candidate_to_interview",
            {"earlier_interviews": [make.finished_interview(make.CANDIDATE_IDS[0])]},
            "already been interviewed",
        ),
        (
            "ranked_candidates",
            {"earlier_interviews": [make.finished_interview(make.CANDIDATE_IDS[0], answers=9)]},
            "score for every question",
        ),
        (
            "ranked_candidates",
            {"earlier_interviews": [make.finished_interview(c) for c in make.CANDIDATE_IDS]},
            "every ranked Candidate has already been interviewed",
        ),
    ],
)
def test_an_inconsistent_run_is_rejected(stage: str, overrides: dict[str, Any], error: str) -> None:
    with pytest.raises(ValidationError, match=error):
        make.run_until(stage, **overrides)


def test_the_placeholder_candidate_is_always_ranked_last() -> None:
    ranked = make.ranked(placeholder=True)
    with pytest.raises(ValidationError, match="ranked last"):
        make.run_until("ranked_candidates", ranked_candidates=[ranked[-1], *ranked[:-1]])


def test_interview_average_and_fit() -> None:
    run = make.run_until("interview_scores", interview_scores=[3, 4] * 5)
    assert run.interview_average() == 3.5 and run.interview_is_fit()
    run = make.run_until("interview_scores", interview_scores=[3] * 10)
    assert run.interview_is_fit() is False


def test_candidates_not_interviewed_leaves_out_earlier_and_current_ones() -> None:
    run = make.run_until(
        "candidate_to_interview",
        earlier_interviews=[make.finished_interview(make.CANDIDATE_IDS[0])],
        candidate_to_interview=make.CANDIDATE_IDS[1],
    )
    assert [entry.candidate.id for entry in run.candidates_not_interviewed()] == [
        make.CANDIDATE_IDS[2]
    ]
