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

/** api/agents/tech_advisor.py */
export type TechnologyOption = {
  name: string;
  summary: string;
  why: string;
  trade_offs: string[];
};

export type TechnologyOptions = {
  options: TechnologyOption[];
};

export type PlannedRole = {
  title: string;
  count: number;
  skills: string[];
  covers_needs: string[];
};

export type TechnologyPlan = {
  technology: string;
  roles: PlannedRole[];
  duration: string;
  focus_role: string;
  focus_role_reason: string;
  /** Computed on the server: total people across all roles. */
  team_size: number;
};

/** api/agents/reviewer.py */
export type ChecklistItem = {
  label: string;
  passed: boolean;
  note: string;
};

export type TechnologyPlanReview = {
  items: ChecklistItem[];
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
  technology_options: TechnologyOptions | null;
  /** Human Gate: the option the user picked. */
  picked_option: TechnologyOption | null;
  technology_plan: TechnologyPlan | null;
  technology_plan_review: TechnologyPlanReview | null;
};

/** api/events.py */
export type StepEvent = { type: "step"; agent: AgentName; message: string };
export type HandoffEvent = { type: "handoff"; to: AgentName; reason: string };
export type ChecklistEvent = {
  type: "checklist";
  agent: AgentName;
  title: string;
  items: ChecklistItem[];
};
/** A point where the Run stops and waits for the user. */
export type HumanGate = {
  kind: "pick_technology_option";
  prompt: string;
};

export type RunUpdateEvent = { type: "run"; run: Run; human_gate: HumanGate | null };
export type ErrorEvent = { type: "error"; message: string };

export type SidePanelEvent = StepEvent | HandoffEvent | ChecklistEvent;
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
