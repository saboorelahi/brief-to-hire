// The Run state lives here, in one useReducer. The browser holds it and sends it whole with
// each request (ADR 0001).

import type {
  Brief,
  EarlierInterview,
  HumanGate,
  InterviewScore,
  RankedCandidate,
  Run,
  SidePanelEvent,
  StreamEvent,
} from "./api/types";

export type RunStatus = "editing" | "running" | "stopped" | "failed";

export type RunAppState = {
  status: RunStatus;
  run: Run | null;
  /** The Human Gate the Run is stopped at, as reported by the server. */
  humanGate: HumanGate | null;
  sidePanel: SidePanelEvent[];
  error: string | null;
  /** Whether Retry can help after the failure: false when the server rejected the Run. */
  canRetry: boolean;
  /** The demo budget is used up: `error` is shown as a calm notice, not as a failure. */
  budgetUsedUp: boolean;
};

export type RunAction =
  | { type: "started"; run: Run }
  | { type: "continued"; run: Run }
  | { type: "received"; event: StreamEvent }
  | { type: "failed"; message: string; canRetry: boolean }
  /** Interview Human Gate: the user scored one answer. Stays in the browser until they decide. */
  | { type: "scored"; questionIndex: number; score: InterviewScore }
  | { type: "reset" };

export const initialRunAppState: RunAppState = {
  status: "editing",
  run: null,
  humanGate: null,
  sidePanel: [],
  error: null,
  canRetry: true,
  budgetUsedUp: false,
};

export function newRun(brief: Brief): Run {
  return {
    brief,
    follow_up: null,
    project_reading: null,
    technology_options: null,
    technology_questions: [],
    picked_option: null,
    own_option: null,
    technology_check: null,
    technology_plan: null,
    technology_plan_review: null,
    technology_plan_send_back: null,
    chosen_role: null,
    bench_match: null,
    bench_member_decision: null,
    ranked_candidates: null,
    earlier_interviews: [],
    candidate_to_interview: null,
    interview_questions: null,
    interview_questions_review: null,
    interview_questions_send_back: null,
    question_change: null,
    questions_changed: false,
    interview_scores: null,
    interview_decision: null,
    kickoff_summary: null,
  };
}

/** Ranked Candidates with no Interview yet, earlier or current (mirrors Run.candidates_not_interviewed). */
export function candidatesNotInterviewed(run: Run): RankedCandidate[] {
  const interviewed = new Set(run.earlier_interviews.map((earlier) => earlier.candidate_id));
  if (run.candidate_to_interview) interviewed.add(run.candidate_to_interview);
  return (run.ranked_candidates ?? []).filter((entry) => !interviewed.has(entry.candidate.id));
}

/**
 * Change technology: back to the options, with the choice, the Technology Plan and the
 * Reviewer's check cleared. Null once the Bench Matcher has run (then only a New Run can
 * change the technology) or when there are no options to go back to.
 */
export function withTechnologyCleared(run: Run): Run | null {
  if (run.bench_match !== null || run.technology_options === null) return null;
  return {
    ...run,
    picked_option: null,
    own_option: null,
    technology_check: null,
    technology_plan: null,
    technology_plan_review: null,
    technology_plan_send_back: null,
    chosen_role: null,
  };
}

/** Whether "Change technology" is offered: a technology is chosen and can still be cleared. */
export function canChangeTechnology(run: Run): boolean {
  const chosen = run.picked_option !== null || run.own_option !== null;
  return chosen && withTechnologyCleared(run) !== null;
}

/**
 * Interview another Candidate: the finished Interview moves into `earlier_interviews`, and the
 * Interview fields are cleared so the user can choose the next Candidate. Null unless every
 * answer is scored.
 */
export function withInterviewFinished(run: Run): Run | null {
  const { candidate_to_interview, interview_questions, interview_scores } = run;
  if (!candidate_to_interview || !interview_questions || !interview_scores) return null;
  const scores = interview_scores.filter((score): score is InterviewScore => score !== null);
  if (scores.length !== interview_questions.questions.length) return null;
  const finished: EarlierInterview = {
    candidate_id: candidate_to_interview,
    interview_questions,
    interview_scores: scores,
  };
  return {
    ...run,
    earlier_interviews: [...run.earlier_interviews, finished],
    candidate_to_interview: null,
    interview_questions: null,
    interview_questions_review: null,
    interview_questions_send_back: null,
    question_change: null,
    questions_changed: false,
    interview_scores: null,
    interview_decision: null,
  };
}

export function runReducer(state: RunAppState, action: RunAction): RunAppState {
  switch (action.type) {
    case "started":
      return { ...initialRunAppState, status: "running", run: action.run };
    case "continued":
      // After a Human Gate, or retrying after a failure: same Run, side panel history kept.
      return { ...state, status: "running", run: action.run, humanGate: null, error: null };
    case "received": {
      const event = action.event;
      switch (event.type) {
        case "step":
        case "handoff":
        case "send_back":
        case "tool":
        case "checklist":
          return { ...state, sidePanel: [...state.sidePanel, event] };
        case "progress":
          // Still running; if the connection drops now, Retry starts from here.
          return { ...state, run: event.run };
        case "run":
          return { ...state, status: "stopped", run: event.run, humanGate: event.human_gate };
        case "error":
          return {
            ...state,
            status: "failed",
            error: event.message,
            canRetry: !event.budget_used_up,
            budgetUsedUp: event.budget_used_up,
          };
      }
      return state;
    }
    case "failed":
      return {
        ...state,
        status: "failed",
        error: action.message,
        canRetry: action.canRetry,
        budgetUsedUp: false,
      };
    case "scored": {
      const run = state.run;
      if (!run?.interview_questions) return state;
      const scores = run.interview_scores ?? run.interview_questions.questions.map(() => null);
      const updated = scores.map((score, index) =>
        index === action.questionIndex ? action.score : score,
      );
      return { ...state, run: { ...run, interview_scores: updated } };
    }
    case "reset":
      return initialRunAppState;
  }
}
