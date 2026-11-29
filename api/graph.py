"""The LangGraph graph: routes between agents, never pauses (ADR 0001).

Each request starts at the router, which picks the next agent from the Run state and emits
the handoff with its reason, or the Reviewer's send-back with its concerns. Every agent node
returns to the router. When the next step is a
Human Gate (or not built yet), the router ends the graph, and the browser holds the Run state
until the user acts. Compiled without a checkpointer; no node calls interrupt().
"""

from dataclasses import dataclass
from typing import Any, Literal, get_args

from langgraph.config import get_stream_writer
from langgraph.graph import END, START, StateGraph

from api.agents.bench_matcher import describe_bench_match, match_focus_role
from api.agents.candidate_finder import describe_ranking, rank_candidates
from api.agents.interviewer import (
    QUESTION_COUNT,
    describe_interview_questions,
    revise_interview_questions,
    write_interview_questions,
)
from api.agents.project_reader import (
    FollowUp,
    describe_reading,
    read_brief,
    read_brief_with_answer,
)
from api.agents.reviewer import Review, review_interview_questions, review_technology_plan
from api.agents.tech_advisor import (
    TechnologyPlan,
    answer_question,
    build_technology_plan,
    check_technology,
    describe_options,
    describe_technology_check,
    describe_technology_plan,
    revise_technology_plan,
    suggest_options,
)
from api.events import (
    ChecklistEvent,
    HandoffEvent,
    HumanGate,
    SendBackEvent,
    StepEvent,
    ToolStepEvent,
)
from api.kickoff_summary import build_kickoff_summary
from api.run_state import Run

NodeName = Literal[
    "project_reader",
    "suggest_options",
    "answer_technology_question",
    "check_technology",
    "build_technology_plan",
    "review_technology_plan",
    "revise_technology_plan",
    "match_bench",
    "find_candidates",
    "write_interview_questions",
    "review_interview_questions",
    "revise_interview_questions",
    "write_kickoff_summary",
]
WORK_NODES: tuple[NodeName, ...] = get_args(NodeName)

ANSWER_FOLLOW_UP = HumanGate(
    kind="answer_follow_up", prompt="Waiting for you: answer the Project Reader's question"
)
PICK_TECHNOLOGY_OPTION = HumanGate(
    kind="pick_technology_option",
    prompt="Waiting for you: pick, edit or write a technology option, or ask the Tech Advisor",
)
CHOOSE_ROLE = HumanGate(kind="choose_role", prompt="Waiting for you: choose the role to staff")
DECIDE_STRONG_MATCH = HumanGate(
    kind="decide_bench_match",
    prompt="Waiting for you: assign the Bench Member, or look at Candidates instead?",
)
DECIDE_CLOSE_MATCH = HumanGate(
    kind="decide_bench_match",
    prompt="Waiting for you: assign and train the Bench Member, or hire a Candidate instead?",
)
CHOOSE_CANDIDATE = HumanGate(
    kind="choose_candidate", prompt="Waiting for you: choose a Candidate to interview"
)
CHOOSE_ANOTHER_CANDIDATE = HumanGate(
    kind="choose_candidate", prompt="Waiting for you: choose another Candidate to interview"
)
INTERVIEW = HumanGate(
    kind="interview",
    prompt="Waiting for you: interview the Candidate, score each answer 1–5, then decide",
)


@dataclass(frozen=True)
class NextStep:
    node: NodeName
    handoff: HandoffEvent | SendBackEvent


def next_step(run: Run) -> NextStep | HumanGate | None:
    """The next node to run, the Human Gate the Run waits at, or None if the Run is finished
    or nothing is built yet for the next step."""
    if run.project_reading is None:
        follow_up = run.follow_up
        if follow_up is not None and follow_up.answer is None:
            return ANSWER_FOLLOW_UP
        reason = "to read the Brief" if follow_up is None else "to read the Brief with your answer"
        return NextStep("project_reader", HandoffEvent(to="Project Reader", reason=reason))
    technology = run.project_reading.technology
    if technology.status == "chosen":
        if run.technology_check is None:
            chosen = technology.chosen_technology or "its technology"
            return NextStep(
                "check_technology",
                HandoffEvent(
                    to="Tech Advisor",
                    reason=f"because the Brief names {chosen}, to check that choice",
                ),
            )
        technology_name = run.technology_check.technology
    else:
        if run.technology_options is None:
            return NextStep(
                "suggest_options",
                HandoffEvent(
                    to="Tech Advisor",
                    reason="because the Brief leaves the technology open, to suggest options",
                ),
            )
        if run.unanswered_technology_question() is not None:
            return NextStep(
                "answer_technology_question",
                HandoffEvent(to="Tech Advisor", reason="to answer your question about the options"),
            )
        own = run.own_option
        if own is not None:
            if run.technology_check is None:
                how = f"edited {own.edited_from}" if own.edited_from else "wrote your own option"
                return NextStep(
                    "check_technology",
                    HandoffEvent(
                        to="Tech Advisor", reason=f"because you {how}, to check {own.name}"
                    ),
                )
            technology_name = run.technology_check.technology
        elif run.picked_option is not None:
            technology_name = run.picked_option.name
        else:
            return PICK_TECHNOLOGY_OPTION
    if run.technology_plan is None:
        return NextStep(
            "build_technology_plan",
            HandoffEvent(
                to="Tech Advisor",
                reason=f"to build the Technology Plan with {technology_name}",
            ),
        )
    if run.technology_plan_review is None:
        revised = run.technology_plan_send_back is not None
        return NextStep(
            "review_technology_plan",
            HandoffEvent(
                to="Reviewer",
                reason=f"to check the {'fixed ' if revised else ''}Technology Plan",
            ),
        )
    if run.technology_plan_review.failed_items() and run.technology_plan_send_back is None:
        return NextStep(
            "revise_technology_plan",
            SendBackEvent(
                to="Tech Advisor",
                work="the Technology Plan",
                failed_items=run.technology_plan_review.failed_items(),
            ),
        )
    if run.chosen_role is None:
        return CHOOSE_ROLE
    if run.bench_match is None:
        return NextStep(
            "match_bench",
            HandoffEvent(
                to="Bench Matcher",
                reason=f"to search the Bench for the role you chose ({run.chosen_role})",
            ),
        )
    match = run.bench_match
    member_name = match.bench_member.name if match.bench_member else "the Bench Member"
    strong = match.match_type == "strong_match"
    if run.has_bench_member_match() and run.bench_member_decision is None:
        return DECIDE_STRONG_MATCH if strong else DECIDE_CLOSE_MATCH
    if run.focus_role_from_bench():
        reason = (
            f"because you assigned {member_name} from the Bench (Strong Match)"
            if strong
            else f"because you chose to assign and train {member_name}"
        )
        return _to_kickoff_summary(run, reason)
    if run.ranked_candidates is None:
        if not run.skipped_bench_member():
            reason = "because no Bench Member fits the Focus Role"
        elif strong:
            reason = f"because you chose to look at Candidates instead of assigning {member_name}"
        else:
            reason = f"because you chose to hire instead of training {member_name}"
        return NextStep("find_candidates", HandoffEvent(to="Candidate Finder", reason=reason))
    if not run.ranked_candidates:
        # Not expected: when nobody fits, the Candidate Finder writes a Placeholder Candidate.
        return None
    chosen = run.ranked_candidate_to_interview()
    if chosen is None:
        return CHOOSE_ANOTHER_CANDIDATE if run.earlier_interviews else CHOOSE_CANDIDATE
    if run.interview_questions is None:
        return NextStep(
            "write_interview_questions",
            HandoffEvent(
                to="Interviewer",
                reason=f"to write {QUESTION_COUNT} questions aimed at "
                f"{chosen.candidate.name}'s weak spots",
            ),
        )
    change = run.question_change
    changed = change is not None and change.applied
    if run.interview_questions_review is None:
        if changed:
            reason = "to check the changed questions"
        elif run.interview_questions_send_back is not None:
            reason = "to check the fixed interview questions"
        else:
            reason = "to check the interview questions"
        return NextStep("review_interview_questions", HandoffEvent(to="Reviewer", reason=reason))
    # Changed questions are checked once and never sent back: one change, one check.
    if (
        run.interview_questions_review.failed_items()
        and run.interview_questions_send_back is None
        and change is None
    ):
        return NextStep(
            "revise_interview_questions",
            SendBackEvent(
                to="Interviewer",
                work="the interview questions",
                failed_items=run.interview_questions_review.failed_items(),
            ),
        )
    if change is not None and not change.applied:
        reason = (
            f"to change the questions as you asked: {change.note}"
            if change.note
            else "to write different questions on the same weak spots, as you asked"
        )
        return NextStep("revise_interview_questions", HandoffEvent(to="Interviewer", reason=reason))
    if run.interview_decision is None:
        return INTERVIEW
    if run.interview_decision == "end_run":
        return _to_kickoff_summary(run, "because you ended the Run; the Focus Role stays open")
    return _to_kickoff_summary(run, f"because you hired {chosen.candidate.name}")


def _to_kickoff_summary(run: Run, reason: str) -> NextStep | None:
    """The Run's last step: write the Kickoff Summary, or None once it is written."""
    if run.kickoff_summary is not None:
        return None  # The Run is finished.
    return NextStep("write_kickoff_summary", HandoffEvent(to="Kickoff Summary", reason=reason))


def router(run: Run) -> dict[str, Any]:
    step = next_step(run)
    if isinstance(step, NextStep):
        get_stream_writer()(step.handoff)
    return {}


def route_from_router(run: Run) -> str:
    step = next_step(run)
    return step.node if isinstance(step, NextStep) else END


def human_gate(run: Run) -> HumanGate | None:
    """The Human Gate the Run is waiting at, if any."""
    step = next_step(run)
    return step if isinstance(step, HumanGate) else None


# Agent nodes: each calls one agent, updates the Run state and emits one side-panel event.
# The Kickoff Summary node instead calls plain code; the router's handoff to it is its event.
# A node may also forward its agent's tool steps as they happen (match_bench_node,
# find_candidates_node).
# The router only sends work here once the fields they read are set.


def _checklist_event(
    title: str, fixed_title: str, review: Review, send_back: Review | None
) -> ChecklistEvent:
    """The Reviewer's checklist for the side panel. A re-check after a send-back gets the fixed
    title; if it still fails, its concerns are carried, not sent back again."""
    if send_back is None:
        return ChecklistEvent(agent="Reviewer", title=title, items=review.items)
    return ChecklistEvent(
        agent="Reviewer",
        title=fixed_title,
        items=review.items,
        concerns_carried=bool(review.failed_items()),
    )


async def project_reader_node(run: Run) -> dict[str, Any]:
    follow_up = run.follow_up
    write = get_stream_writer()
    if follow_up is not None and follow_up.answer is not None:
        reading = await read_brief_with_answer(run.brief.text, follow_up)
        write(StepEvent(agent="Project Reader", message=describe_reading(reading)))
        return {"project_reading": reading}
    result = await read_brief(run.brief.text)
    if isinstance(result, FollowUp):
        write(
            StepEvent(
                agent="Project Reader",
                message=f"The Brief is too thin to plan from, so asked one question: "
                f"{result.question}",
            )
        )
        return {"follow_up": result}
    write(StepEvent(agent="Project Reader", message=describe_reading(result)))
    return {"project_reading": result}


async def suggest_options_node(run: Run) -> dict[str, Any]:
    assert run.project_reading is not None
    options = await suggest_options(run.brief_for_agents(), run.project_reading)
    get_stream_writer()(StepEvent(agent="Tech Advisor", message=describe_options(options)))
    return {"technology_options": options}


async def answer_technology_question_node(run: Run) -> dict[str, Any]:
    question = run.unanswered_technology_question()
    assert run.project_reading is not None and run.technology_options is not None
    assert question is not None
    earlier = run.technology_questions[:-1]
    answer = await answer_question(
        run.brief_for_agents(),
        run.project_reading,
        run.technology_options,
        earlier,
        question.question,
    )
    get_stream_writer()(StepEvent(agent="Tech Advisor", message=f"Answered: {answer}"))
    answered = question.model_copy(update={"answer": answer})
    return {"technology_questions": [*earlier, answered]}


async def check_technology_node(run: Run) -> dict[str, Any]:
    assert run.project_reading is not None
    check = await check_technology(run.brief_for_agents(), run.project_reading, run.own_option)
    get_stream_writer()(StepEvent(agent="Tech Advisor", message=describe_technology_check(check)))
    return {"technology_check": check}


async def build_technology_plan_node(run: Run) -> dict[str, Any]:
    choice = run.technology_choice()
    assert run.project_reading is not None and choice is not None
    technology_plan = await build_technology_plan(
        run.brief_for_agents(), run.project_reading, choice
    )
    get_stream_writer()(
        StepEvent(agent="Tech Advisor", message=describe_technology_plan(technology_plan))
    )
    return {"technology_plan": technology_plan}


async def review_technology_plan_node(run: Run) -> dict[str, Any]:
    choice = run.technology_choice()
    assert run.project_reading is not None and run.technology_plan is not None
    assert choice is not None
    review = await review_technology_plan(
        run.brief_for_agents(), run.project_reading, choice, run.technology_plan
    )
    get_stream_writer()(
        _checklist_event(
            "Technology Plan checklist",
            "Fixed Technology Plan checklist",
            review,
            run.technology_plan_send_back,
        )
    )
    return {"technology_plan_review": review}


async def revise_technology_plan_node(run: Run) -> dict[str, Any]:
    choice = run.technology_choice()
    assert run.project_reading is not None and run.technology_plan is not None
    assert choice is not None and run.technology_plan_review is not None
    review = run.technology_plan_review
    technology_plan = await revise_technology_plan(
        run.brief_for_agents(), run.project_reading, choice, run.technology_plan, review.concerns()
    )
    get_stream_writer()(
        StepEvent(
            agent="Tech Advisor",
            message=f"Fixed the Technology Plan. {describe_technology_plan(technology_plan)}",
        )
    )
    # The failed review is kept as the send-back, so the fixed plan is checked again only once.
    return {
        "technology_plan": technology_plan,
        "technology_plan_review": None,
        "technology_plan_send_back": review,
    }


def _technology_plan_for_chosen_role(run: Run) -> TechnologyPlan:
    """The plan the staffing agents work on; the router only sends work to them once the
    user has chosen the role."""
    plan = run.technology_plan_for_chosen_role()
    assert plan is not None
    return plan


async def match_bench_node(run: Run) -> dict[str, Any]:
    plan = _technology_plan_for_chosen_role(run)
    write = get_stream_writer()
    bench_match = await match_focus_role(
        plan,
        # The search tool's calls and results stream to the side panel as they happen.
        on_tool_step=lambda step: write(ToolStepEvent(agent="Bench Matcher", step=step)),
    )
    write(StepEvent(agent="Bench Matcher", message=describe_bench_match(bench_match)))
    return {"bench_match": bench_match}


async def find_candidates_node(run: Run) -> dict[str, Any]:
    plan = _technology_plan_for_chosen_role(run)
    write = get_stream_writer()
    ranked = await rank_candidates(
        plan,
        on_tool_step=lambda step: write(ToolStepEvent(agent="Candidate Finder", step=step)),
    )
    write(StepEvent(agent="Candidate Finder", message=describe_ranking(ranked)))
    return {"ranked_candidates": ranked}


async def write_interview_questions_node(run: Run) -> dict[str, Any]:
    plan = _technology_plan_for_chosen_role(run)
    chosen = run.ranked_candidate_to_interview()
    assert chosen is not None
    questions = await write_interview_questions(plan, chosen)
    get_stream_writer()(
        StepEvent(agent="Interviewer", message=describe_interview_questions(questions))
    )
    return {"interview_questions": questions}


async def review_interview_questions_node(run: Run) -> dict[str, Any]:
    plan = _technology_plan_for_chosen_role(run)
    assert run.interview_questions is not None
    chosen = run.ranked_candidate_to_interview()
    assert chosen is not None
    review = await review_interview_questions(plan, chosen, run.interview_questions)
    change = run.question_change
    if change is not None and change.applied:
        # The user's change is checked once; a failed item is carried, not sent back.
        event = ChecklistEvent(
            agent="Reviewer",
            title="Changed interview questions checklist",
            items=review.items,
            concerns_carried=bool(review.failed_items()),
        )
    else:
        event = _checklist_event(
            "Interview questions checklist",
            "Fixed interview questions checklist",
            review,
            run.interview_questions_send_back,
        )
    get_stream_writer()(event)
    return {"interview_questions_review": review}


async def revise_interview_questions_node(run: Run) -> dict[str, Any]:
    plan = _technology_plan_for_chosen_role(run)
    assert run.interview_questions is not None
    assert run.interview_questions_review is not None
    chosen = run.ranked_candidate_to_interview()
    assert chosen is not None
    change = run.question_change
    if change is not None and not change.applied:
        questions = await revise_interview_questions(plan, chosen, run.interview_questions, change)
        get_stream_writer()(
            StepEvent(
                agent="Interviewer",
                message="Changed the questions as you asked. "
                + describe_interview_questions(questions),
            )
        )
        # The Reviewer checks the changed set once; any earlier send-back is kept.
        return {
            "interview_questions": questions,
            "interview_questions_review": None,
            "question_change": change.model_copy(update={"applied": True}),
        }
    review = run.interview_questions_review
    questions = await revise_interview_questions(
        plan, chosen, run.interview_questions, review.concerns()
    )
    get_stream_writer()(
        StepEvent(
            agent="Interviewer",
            message=f"Fixed the questions. {describe_interview_questions(questions)}",
        )
    )
    return {
        "interview_questions": questions,
        "interview_questions_review": None,
        "interview_questions_send_back": review,
    }


def write_kickoff_summary_node(run: Run) -> dict[str, Any]:
    return {"kickoff_summary": build_kickoff_summary(run)}


_builder = StateGraph(Run)
_builder.add_node("router", router)
_builder.add_node("project_reader", project_reader_node)
_builder.add_node("suggest_options", suggest_options_node)
_builder.add_node("answer_technology_question", answer_technology_question_node)
_builder.add_node("check_technology", check_technology_node)
_builder.add_node("build_technology_plan", build_technology_plan_node)
_builder.add_node("review_technology_plan", review_technology_plan_node)
_builder.add_node("revise_technology_plan", revise_technology_plan_node)
_builder.add_node("match_bench", match_bench_node)
_builder.add_node("find_candidates", find_candidates_node)
_builder.add_node("write_interview_questions", write_interview_questions_node)
_builder.add_node("review_interview_questions", review_interview_questions_node)
_builder.add_node("revise_interview_questions", revise_interview_questions_node)
_builder.add_node("write_kickoff_summary", write_kickoff_summary_node)
_builder.add_edge(START, "router")
_builder.add_conditional_edges("router", route_from_router, [*WORK_NODES, END])
for _node in WORK_NODES:
    _builder.add_edge(_node, "router")

graph = _builder.compile()
