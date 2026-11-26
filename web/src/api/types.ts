// Mirrors the Pydantic models in api/. Keep the two in step.

/** api/events.py: AgentName */
export type AgentName =
  | "Project Reader"
  | "Tech Advisor"
  | "Reviewer"
  | "Bench Matcher"
  | "Candidate Finder"
  | "Interviewer";

/** api/agents/project_reader.py */
export type TechnologyStatus = "chosen" | "open";

export type ProjectNeed = {
  name: string;
  skills: string[];
};

export type TechnologyDecision = {
  status: TechnologyStatus;
  chosen_technology: string | null;
  reason: string;
};

export type ProjectReading = {
  summary: string;
  needs: ProjectNeed[];
  technology: TechnologyDecision;
};

/** api/run_state.py: BRIEF_MAX_CHARS */
export const BRIEF_MAX_CHARS = 20_000;

/** api/run_state.py */
export type Brief = {
  text: string;
};

export type Run = {
  brief: Brief;
  project_reading: ProjectReading | null;
};

/** api/events.py */
export type StepEvent = { type: "step"; agent: AgentName; message: string };
export type HandoffEvent = { type: "handoff"; to: AgentName; reason: string };
export type RunUpdateEvent = { type: "run"; run: Run };
export type ErrorEvent = { type: "error"; message: string };

export type SidePanelEvent = StepEvent | HandoffEvent;
export type StreamEvent = SidePanelEvent | RunUpdateEvent | ErrorEvent;

/** api/index.py */
export type SampleBrief = {
  id: string;
  title: string;
  technology: TechnologyStatus;
  text: string;
};

export type RunRequest = {
  run: Run;
};
