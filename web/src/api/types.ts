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

/** api/sample_data.py */
export type BenchSkill = {
  name: string;
  level: "basic" | "working" | "expert";
};

export type BenchMember = {
  id: string;
  name: string;
  title: string;
  seniority: "junior" | "mid" | "senior";
  skills: BenchSkill[];
  /** ISO date, e.g. "2026-11-20". */
  available_from: string;
  current_project: string;
};

/** api/agents/bench_matcher.py */
export type MatchType = "strong_match" | "close_match" | "no_match";

export type BenchMatch = {
  match_type: MatchType;
  bench_member: BenchMember | null;
  /** ISO date the Bench Member starts: tomorrow, or the day they are free (within 30 days). */
  start_date: string | null;
  reasoning: string;
  skill_gaps: string[];
};

/** api/tool_steps.py */
export type ToolStep = {
  tool: string;
  phase: "call" | "result";
  detail: string;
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
  bench_match: BenchMatch | null;
};

/** api/events.py */
export type StepEvent = { type: "step"; agent: AgentName; message: string };
export type HandoffEvent = { type: "handoff"; to: AgentName; reason: string };
export type ToolStepEvent = { type: "tool"; agent: AgentName; step: ToolStep };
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

export type SidePanelEvent = StepEvent | HandoffEvent | ToolStepEvent | ChecklistEvent;
export type StreamEvent = SidePanelEvent | RunUpdateEvent | ErrorEvent;

/** api/sample_data.py */
export type SampleBrief = {
  id: string;
  title: string;
  technology: TechnologyStatus;
  text: string;
};

export type RunRequest = {
  run: Run;
};
