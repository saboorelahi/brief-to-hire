"""One request through the real graph and stream, with the agents' tasks replaced by fakes:
failures and Retry, progress, send-backs end to end, the spend cap, and how the LLM-call
wrapper turns errors into messages."""

import asyncio
import json
from collections import Counter
from collections.abc import Callable
from typing import Any

import httpx
import pytest
from pydantic_ai import Agent
from pydantic_ai.exceptions import ModelHTTPError
from pydantic_ai.messages import ModelMessage, ModelResponse
from pydantic_ai.models import Model
from pydantic_ai.models.function import AgentInfo, FunctionModel

import api.graph
import api.spend
from api.agents.interviewer import InterviewQuestions, QuestionChange
from api.agents.reviewer import InterviewQuestionsReview, TechnologyPlanReview
from api.agents.tech_advisor import TechnologyPlan
from api.domain_types import TechnologyStatus
from api.llm_call import LlmCallError, call_agent
from api.run_state import Run
from api.run_stream import stream_run_stage
from api.spend import DEMO_BUDGET_USED_UP
from tests import builders as make

Event = dict[str, Any]


def _stream(run: Run) -> list[Event]:
    async def collect() -> list[Event]:
        return [json.loads(chunk.removeprefix("data: ")) async for chunk in stream_run_stage(run)]

    return asyncio.run(collect())


class FakeAgents:
    """Replaces every agent task the graph calls; counts calls and can fail one once."""

    def __init__(
        self, monkeypatch: pytest.MonkeyPatch, technology: TechnologyStatus = "open"
    ) -> None:
        self.calls: Counter[str] = Counter()
        self.fail_once: str | None = None
        self.technology_plan_reviews: list[TechnologyPlanReview] = []
        outputs: dict[str, Callable[[], Any]] = {
            "read_brief": lambda: make.reading(technology),
            "suggest_options": make.options,
            "check_technology": make.technology_check,
            "build_technology_plan": make.technology_plan,
            "revise_technology_plan": make.technology_plan,
            "review_technology_plan": lambda: (
                self.technology_plan_reviews.pop(0)
                if self.technology_plan_reviews
                else make.technology_plan_review()
            ),
            "match_focus_role": make.bench_match,
            "rank_candidates": make.ranked,
            "write_interview_questions": make.questions,
            "review_interview_questions": make.questions_review,
            "revise_interview_questions": make.questions,
        }
        for name, output in outputs.items():
            monkeypatch.setattr(api.graph, name, self._fake(name, output))

    def _fake(self, name: str, output: Callable[[], object]) -> Callable[..., object]:
        async def fake(*_args: object, **_kwargs: object) -> object:
            self.calls[name] += 1
            if name == self.fail_once:
                self.fail_once = None
                raise LlmCallError(f"The {name} couldn't finish: the AI service is down.")
            return output()

        return fake


def _answer_gate(run: dict[str, Any], gate: str) -> None:
    if gate == "pick_technology_option":
        run["picked_option"] = run["technology_options"]["options"][0]
    elif gate == "choose_role":
        run["chosen_role"] = run["technology_plan"]["focus_role"]
    elif gate == "choose_candidate":
        run["candidate_to_interview"] = make.CANDIDATE_IDS[0]
    elif gate == "interview":
        run["interview_scores"] = [4] * 10
        run["interview_decision"] = "hire"


def _drive(agents: FakeAgents) -> tuple[dict[str, Any], list[str]]:
    """Run a whole Run as the browser would: answer each Human Gate, Retry after an error."""
    run: dict[str, Any] = make.run().model_dump()
    errors: list[str] = []
    for _ in range(20):
        events = _stream(Run.model_validate(run))
        last = events[-1]
        if last["type"] == "error":
            errors.append(last["message"])
            assert events[-2]["type"] == "run"  # the work so far comes back first
            run = events[-2]["run"]
            continue
        run = last["run"]
        if run["kickoff_summary"]:
            return run, errors
        _answer_gate(run, last["human_gate"]["kind"])
    raise AssertionError("the Run did not finish")


STAGES = [
    "read_brief",
    "build_technology_plan",
    "review_technology_plan",
    "match_focus_role",
    "rank_candidates",
    "write_interview_questions",
    "review_interview_questions",
]


CASES = [("open", stage) for stage in [*STAGES, "suggest_options"]] + [
    ("chosen", stage) for stage in [*STAGES, "check_technology"]
]


@pytest.mark.parametrize(("technology", "stage"), CASES)
def test_a_failure_in_any_stage_is_recovered_by_retry(
    monkeypatch: pytest.MonkeyPatch, technology: str, stage: str
) -> None:
    agents = FakeAgents(monkeypatch, technology)
    agents.fail_once = stage
    run, errors = _drive(agents)
    assert errors == [f"The {stage} couldn't finish: the AI service is down."]
    assert run["kickoff_summary"] is not None
    # Retry carried on from the Run state: only the failed agent ran twice.
    assert [name for name, count in agents.calls.items() if count > 1] == [stage]


def test_progress_is_streamed_after_each_agent(monkeypatch: pytest.MonkeyPatch) -> None:
    FakeAgents(monkeypatch)
    events = _stream(make.run_until("chosen_role"))
    progress = [event["run"] for event in events if event["type"] == "progress"]
    assert progress[0]["bench_match"] is not None
    assert progress[0]["ranked_candidates"] is None
    assert progress[-1]["ranked_candidates"] is not None


def test_a_failed_technology_plan_is_sent_back_once_and_checked_again(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    agents = FakeAgents(monkeypatch)
    agents.technology_plan_reviews = [
        make.technology_plan_review(True, False),
        make.technology_plan_review(True, False),
    ]
    events = _stream(make.run_until("picked_option"))
    kinds = [event["type"] for event in events]
    assert kinds.count("send_back") == 1
    checklists = [event for event in events if event["type"] == "checklist"]
    assert [c["title"] for c in checklists] == [
        "Technology Plan checklist",
        "Fixed Technology Plan checklist",
    ]
    assert checklists[1]["concerns_carried"] is True
    assert agents.calls["revise_technology_plan"] == 1
    # The Run moved on after the second check, to the user's choice of role.
    assert events[-1]["human_gate"]["kind"] == "choose_role"


@pytest.mark.parametrize("review_passes", [True, False])
def test_a_question_change_is_rewritten_checked_once_and_back_at_the_interview(
    monkeypatch: pytest.MonkeyPatch, review_passes: bool
) -> None:
    FakeAgents(monkeypatch)
    reasons: list[object] = []
    reviews: list[InterviewQuestionsReview] = []

    async def revise(*args: object) -> InterviewQuestions:
        reasons.append(args[3])
        return make.questions()

    async def review(*_args: object) -> InterviewQuestionsReview:
        reviews.append(make.questions_review(True, review_passes, True))
        return reviews[-1]

    monkeypatch.setattr(api.graph, "revise_interview_questions", revise)
    monkeypatch.setattr(api.graph, "review_interview_questions", review)
    run = make.run_until("interview_questions_review", question_change={"note": "Harder"})
    events = _stream(run)

    panel = [event for event in events if event["type"] not in ("progress", "run")]
    assert [(event["type"], event.get("to") or event.get("agent")) for event in panel] == [
        ("handoff", "Interviewer"),
        ("step", "Interviewer"),
        ("handoff", "Reviewer"),
        ("checklist", "Reviewer"),
    ]
    assert panel[0]["reason"] == "to change the questions as you asked: Harder"
    assert panel[2]["reason"] == "to check the changed questions"
    assert panel[3]["title"] == "Changed interview questions checklist"
    assert panel[3]["concerns_carried"] is not review_passes
    assert reasons == [QuestionChange(note="Harder")]
    assert len(reviews) == 1  # one change, one check: never sent back
    last = events[-1]
    assert last["human_gate"]["kind"] == "interview"
    assert last["run"]["question_change"] == {"note": "Harder"}
    assert last["run"]["questions_changed"] is True


def test_every_staffing_agent_works_on_the_role_the_user_chose(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    FakeAgents(monkeypatch)
    staffed: list[tuple[str, str]] = []

    def recording(name: str, output: Callable[[], object]) -> Callable[..., object]:
        async def fake(technology_plan: TechnologyPlan, *_args: object, **_kw: object) -> object:
            staffed.append((name, technology_plan.focus_planned_role().title))
            return output()

        return fake

    for name, output in [
        ("match_focus_role", make.bench_match),
        ("rank_candidates", make.ranked),
        ("write_interview_questions", make.questions),
        ("review_interview_questions", make.questions_review),
    ]:
        monkeypatch.setattr(api.graph, name, recording(name, output))
    run = make.run_until("chosen_role", chosen_role="Mobile developer")
    run = Run.model_validate(_stream(run)[-1]["run"])  # Bench Matcher, then Candidate Finder
    run = run.model_copy(update={"candidate_to_interview": make.CANDIDATE_IDS[0]})
    _stream(run)  # Interviewer, then the Reviewer's check of the questions
    assert staffed == [
        ("match_focus_role", "Mobile developer"),
        ("rank_candidates", "Mobile developer"),
        ("write_interview_questions", "Mobile developer"),
        ("review_interview_questions", "Mobile developer"),
    ]


# --- Spend cap ------------------------------------------------------------------------------


def _gateway(monkeypatch: pytest.MonkeyPatch, reply: httpx.Response | None) -> list[str]:
    """Point the spend lookup at a fake LiteLLM that answers /key/info with `reply`."""
    seen: list[str] = []

    def handle(request: httpx.Request) -> httpx.Response:
        seen.append(f"{request.url.path} {request.headers.get('authorization')}")
        if reply is None:
            raise httpx.ConnectError("gateway down")
        return reply

    real_client = httpx.AsyncClient
    monkeypatch.setattr(
        api.spend.httpx,
        "AsyncClient",
        lambda **kwargs: real_client(transport=httpx.MockTransport(handle), **kwargs),
    )
    monkeypatch.setenv("LLM_BASE_URL", "https://gateway.example/v1")
    monkeypatch.setenv("LLM_API_KEY", "test-key")
    return seen


def _spend(spend: float, max_budget: float = 25.0) -> httpx.Response:
    return httpx.Response(200, json={"info": {"spend": spend, "max_budget": max_budget}})


def _run_starts(monkeypatch: pytest.MonkeyPatch, run: Run | None = None) -> bool:
    """Whether the request runs the Run rather than stopping it at the spend cap."""
    FakeAgents(monkeypatch)
    events = _stream(run or make.run())
    return not any(event.get("budget_used_up") for event in events)


def test_a_new_run_starts_under_the_cap(monkeypatch: pytest.MonkeyPatch) -> None:
    seen = _gateway(monkeypatch, _spend(1.0))
    assert _run_starts(monkeypatch)
    assert seen == ["/key/info Bearer test-key"]


def test_a_new_run_stops_at_the_cap_with_a_calm_notice(monkeypatch: pytest.MonkeyPatch) -> None:
    _gateway(monkeypatch, _spend(24.6))
    agents = FakeAgents(monkeypatch)
    events = _stream(make.run())
    assert events[-1] == {"type": "error", "message": DEMO_BUDGET_USED_UP, "budget_used_up": True}
    assert not agents.calls


def test_the_cap_comes_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    _gateway(monkeypatch, _spend(6.0))
    monkeypatch.setenv("LLM_SPEND_CAP_USD", "5")
    assert not _run_starts(monkeypatch)


def test_a_run_in_progress_may_finish_over_the_cap(monkeypatch: pytest.MonkeyPatch) -> None:
    _gateway(monkeypatch, _spend(30.0))
    assert _run_starts(monkeypatch, make.run_until("picked_option"))


@pytest.mark.parametrize(
    "reply",
    [
        httpx.Response(404),
        httpx.Response(200, json=[1, 2]),
        httpx.Response(200, text="<html>not json</html>"),
        httpx.Response(200, json={"info": {"spend": "lots"}}),
        None,  # the gateway is down
    ],
)
def test_an_unreadable_spend_lets_the_run_start(
    monkeypatch: pytest.MonkeyPatch, reply: httpx.Response | None
) -> None:
    _gateway(monkeypatch, reply)
    assert _run_starts(monkeypatch)


# --- The LLM-call wrapper -------------------------------------------------------------------


def _failing_with(error: Exception) -> FunctionModel:
    def respond(_messages: list[ModelMessage], _info: AgentInfo) -> ModelResponse:
        raise error

    return FunctionModel(respond)


_agent = Agent(name="Test Agent")


def _error_from_agent_call(use_model: Callable[[Model], None], model: Model) -> LlmCallError:
    use_model(model)
    with pytest.raises(LlmCallError) as caught:
        asyncio.run(
            call_agent(
                _agent, "hi", task_instructions="", output_type=str, model_env_var="TEST_MODEL"
            )
        )
    return caught.value


def test_a_gateway_budget_refusal_becomes_the_calm_notice(
    use_model: Callable[[Model], None],
) -> None:
    body = {"error": {"message": "Budget has been exceeded!", "type": "budget_exceeded"}}
    error = _error_from_agent_call(use_model, _failing_with(ModelHTTPError(400, "m", body=body)))
    assert str(error) == DEMO_BUDGET_USED_UP and error.budget_used_up


def test_other_failures_name_the_agent_and_can_be_retried(
    use_model: Callable[[Model], None],
) -> None:
    body = {"error": {"message": "max_tokens exceeds the thinking budget"}}
    error = _error_from_agent_call(use_model, _failing_with(ModelHTTPError(400, "m", body=body)))
    assert str(error).startswith("The Test Agent couldn't finish:")
    assert not error.budget_used_up
