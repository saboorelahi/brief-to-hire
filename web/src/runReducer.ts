// The Run state lives here, in one useReducer. The browser holds it and sends it whole with
// each request (ADR 0001).

import type { Brief, Run, SidePanelEvent, StreamEvent } from "./api/types";

export type RunStatus = "editing" | "running" | "stopped" | "failed";

export type RunAppState = {
  status: RunStatus;
  run: Run | null;
  sidePanel: SidePanelEvent[];
  error: string | null;
};

export type RunAction =
  | { type: "started"; run: Run }
  | { type: "received"; event: StreamEvent }
  | { type: "failed"; message: string }
  | { type: "reset" };

export const initialRunAppState: RunAppState = {
  status: "editing",
  run: null,
  sidePanel: [],
  error: null,
};

export function newRun(brief: Brief): Run {
  return { brief, project_reading: null };
}

export function runReducer(state: RunAppState, action: RunAction): RunAppState {
  switch (action.type) {
    case "started":
      return { status: "running", run: action.run, sidePanel: [], error: null };
    case "received": {
      const event = action.event;
      switch (event.type) {
        case "step":
        case "handoff":
          return { ...state, sidePanel: [...state.sidePanel, event] };
        case "run":
          return { ...state, status: "stopped", run: event.run };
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
