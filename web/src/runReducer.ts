// The Run state lives here, in one useReducer. The browser holds it and sends it whole with
// each request (ADR 0001).

import type { Brief, HumanGate, Run, SidePanelEvent, StreamEvent } from "./api/types";

export type RunStatus = "editing" | "running" | "stopped" | "failed";

export type RunAppState = {
  status: RunStatus;
  run: Run | null;
  /** The Human Gate the Run is stopped at, as reported by the server. */
  humanGate: HumanGate | null;
  sidePanel: SidePanelEvent[];
  error: string | null;
};

export type RunAction =
  | { type: "started"; run: Run }
  | { type: "continued"; run: Run }
  | { type: "received"; event: StreamEvent }
  | { type: "failed"; message: string }
  | { type: "reset" };

export const initialRunAppState: RunAppState = {
  status: "editing",
  run: null,
  humanGate: null,
  sidePanel: [],
  error: null,
};

export function newRun(brief: Brief): Run {
  return {
    brief,
    project_reading: null,
    technology_options: null,
    picked_option: null,
    technology_plan: null,
    technology_plan_review: null,
    bench_match: null,
    ranked_candidates: null,
    candidate_to_interview: null,
  };
}

export function runReducer(state: RunAppState, action: RunAction): RunAppState {
  switch (action.type) {
    case "started":
      return { status: "running", run: action.run, humanGate: null, sidePanel: [], error: null };
    case "continued":
      // After a Human Gate, or retrying after a failure: same Run, side panel history kept.
      return { ...state, status: "running", run: action.run, humanGate: null, error: null };
    case "received": {
      const event = action.event;
      switch (event.type) {
        case "step":
        case "handoff":
        case "tool":
        case "checklist":
          return { ...state, sidePanel: [...state.sidePanel, event] };
        case "run":
          return { ...state, status: "stopped", run: event.run, humanGate: event.human_gate };
        case "error":
          return { ...state, status: "failed", error: event.message };
      }
      return state;
    }
    case "failed":
      return { ...state, status: "failed", error: action.message };
    case "reset":
      return initialRunAppState;
  }
}
