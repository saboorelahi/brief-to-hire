"""The Kickoff Summary for each way a Run can end. It is plain code, so no model is needed."""

from datetime import date

from api.kickoff_summary import KickoffSummary, build_kickoff_summary, format_day, hire_start_date
from tests import builders as make


def _focus_line(summary: KickoffSummary) -> str:
    return next(line for line in summary.markdown.splitlines() if "(Focus Role" in line)


def test_hire_starts_one_month_from_today() -> None:
    summary = build_kickoff_summary(make.run_until("interview_scores", interview_decision="hire"))
    assert summary.start_date == hire_start_date()
    assert "Zarin Qadeer, hired Candidate, Interview average 4.0 of 5 (Fit)" in _focus_line(summary)
    assert summary.interviews == []  # only one Interview: nothing extra to list
    assert summary.markdown.startswith("# Kickoff Summary")


def test_the_summary_staffs_the_role_the_user_chose() -> None:
    run = make.run_until(
        "interview_scores", chosen_role="Mobile developer", interview_decision="hire"
    )
    summary = build_kickoff_summary(run)
    assert summary.focus_role == "Mobile developer"
    assert _focus_line(summary).startswith("- **Mobile developer** (Focus Role, 1 person)")
    assert "- **Backend developer** (2 people): to be staffed" in summary.markdown


def test_strong_match_is_filled_from_the_bench() -> None:
    summary = build_kickoff_summary(
        make.run_until(
            "bench_match",
            bench_match=make.bench_match("strong_match"),
            bench_member_decision="assign",
        )
    )
    assert "from the Bench, Strong Match" in summary.filled_how
    assert summary.start_date is not None and summary.start_date > date.today()
    assert "sooner than hiring" in summary.start_note
    assert summary.training_notes == []


def test_close_match_assigned_with_training_has_training_notes() -> None:
    summary = build_kickoff_summary(
        make.run_until(
            "bench_match",
            bench_match=make.bench_match("close_match"),
            bench_member_decision="assign",
        )
    )
    assert "Close Match, assigned with training" in summary.filled_how
    assert summary.training_notes[0].startswith("Node.js:")
    assert "## Training notes" in summary.markdown


def test_a_skipped_bench_member_is_noted_in_the_risks() -> None:
    run = make.run_until(
        "interview_scores",
        bench_match=make.bench_match("strong_match"),
        bench_member_decision="look_at_candidates",
        interview_decision="hire",
    )
    summary = build_kickoff_summary(run)
    assert "hired Candidate" in summary.filled_how  # the hire fills the Focus Role
    note = next(risk for risk in summary.risk_notes if "from the Bench was a" in risk)
    assert note.startswith("Tamsin Vell from the Bench was a Strong Match and could have started")
    assert note.endswith("you chose to look at Candidates instead.")


def test_a_skipped_close_match_is_noted_with_its_own_wording() -> None:
    run = make.run_until(
        "interview_scores",
        bench_match=make.bench_match("close_match"),
        bench_member_decision="look_at_candidates",
        interview_decision="end_run",
    )
    note = next(r for r in build_kickoff_summary(run).risk_notes if "from the Bench was a" in r)
    assert "was a Close Match" in note
    assert note.endswith("you chose to hire a Candidate instead of training them.")


def test_end_the_run_marks_the_focus_role_open() -> None:
    finished = make.finished_interview(make.CANDIDATE_IDS[0])
    run = make.run_until(
        "interview_scores",
        earlier_interviews=[finished],
        candidate_to_interview=make.CANDIDATE_IDS[1],
        interview_decision="end_run",
    )
    summary = build_kickoff_summary(run)
    assert summary.focus_role_open and summary.start_date is None
    assert "Still open, no Candidate hired after 2 Interviews." in _focus_line(summary)
    assert "**Not set**" in summary.markdown
    assert len(summary.interviews) == 2 and "(hired)" not in " ".join(summary.interviews)
    # The next step names who is left to interview: only the third ranked Candidate.
    assert summary.onboarding_notes[0].startswith("Next, interview")
    assert "(#3)" in summary.onboarding_notes[0] and "(#1)" not in summary.onboarding_notes[0]


def test_hire_after_several_interviews_lists_them_all() -> None:
    finished = make.finished_interview(make.CANDIDATE_IDS[0])
    run = make.run_until(
        "interview_scores",
        earlier_interviews=[finished],
        candidate_to_interview=make.CANDIDATE_IDS[1],
        interview_decision="hire",
    )
    summary = build_kickoff_summary(run)
    assert summary.interviews[0].endswith("2.0 of 5, Not a fit")
    assert summary.interviews[1].endswith("4.0 of 5, Fit (hired)")


def test_a_hired_placeholder_candidate_is_named_as_a_stand_in() -> None:
    run = make.run_until(
        "interview_scores",
        ranked_candidates=make.ranked(placeholder=True),
        candidate_to_interview="placeholder",
        interview_decision="hire",
    )
    summary = build_kickoff_summary(run)
    assert "Placeholder Candidate, hired as a stand-in for a real Candidate" in _focus_line(summary)
    assert any("Placeholder Candidate, because no one" in risk for risk in summary.risk_notes)
    assert "the new team member" in summary.onboarding_notes[0]


def test_concerns_still_open_after_a_send_back_are_risk_notes() -> None:
    run = make.run_until(
        "interview_scores",
        technology_plan_review=make.technology_plan_review(True, False),
        technology_plan_send_back=make.technology_plan_review(False),
        interview_decision="hire",
    )
    summary = build_kickoff_summary(run)
    assert (
        "Reviewer concern about the Technology Plan, still open after one send-back: Note 1."
        in summary.risk_notes
    )


def test_a_concern_about_the_changed_questions_is_a_risk_note() -> None:
    run = make.run_until(
        "interview_scores",
        # Sent back once earlier, then changed as the user asked: the concern is the new set's.
        interview_questions_send_back=make.questions_review(False),
        interview_questions_review=make.questions_review(True, False),
        question_change={"note": "Harder"},
        questions_changed=True,
        interview_decision="hire",
    )
    summary = build_kickoff_summary(run)
    assert "Reviewer concern about the changed interview questions: Note 1." in summary.risk_notes


def test_dates_read_like_27_dec_2026() -> None:
    assert format_day(date(2026, 12, 27)) == "27 Dec 2026"
