// Mirrors the Pydantic models in api/. Keep the two in step.

/** api/events.py: AgentName */
export type AgentName =
  | "Project Reader"
  | "Tech Advisor"
  | "Reviewer"
  | "Bench Matcher"
  | "Candidate Finder"
  | "Interviewer";

/** api/events.py: HandoffTarget, where work can be handed: an agent, or the end of the Run. */
export type HandoffTarget = AgentName | "Kickoff Summary";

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

/** Human Gate: the Project Reader's one question about a thin Brief, and the user's answer. */
export type FollowUp = {
  question: string;
  answer: string | null;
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

/** api/agents/tech_advisor.py: MAX_TECHNOLOGY_QUESTIONS, questions about the options per Run. */
export const MAX_TECHNOLOGY_QUESTIONS = 3;

/** A question the user asked about the options, and the Tech Advisor's answer. */
export type TechnologyQuestion = {
  question: string;
  answer: string | null;
};

/** Human Gate: a technology option the user wrote, or edited from a suggested one. */
export type OwnTechnologyOption = {
  name: string;
  notes: string;
  /** The suggested option it was edited from, if any. */
  edited_from: string | null;
};

/** The Tech Advisor's check of a chosen technology: the client's, or the user's own option. */
export type TechnologyCheck = {
  technology: string;
  makes_sense: boolean;
  assessment: string;
  risks: string[];
  /** The user's own option, when that is what was checked; null for the client's choice. */
  user_option: OwnTechnologyOption | null;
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

/** A Reviewer checklist, in display order. */
export type Review = {
  items: ChecklistItem[];
};

export type TechnologyPlanReview = Review;

export type InterviewQuestionsReview = Review;

/** api/agents/interviewer.py */
export type InterviewQuestion = {
  question: string;
  /** The weak spot this question probes. */
  weak_spot: string;
  sample_answer: string;
};

export type InterviewQuestions = {
  weak_spots: string[];
  questions: InterviewQuestion[];
};

/** api/agents/interviewer.py: QUESTION_CHANGE_MAX_CHARS, the longest question-change note. */
export const QUESTION_CHANGE_MAX_CHARS = 300;

/**
 * Human Gate: the user asked the Interviewer, in their own words, to change the questions for
 * this Candidate before scoring. At most once per Candidate (see Run.questions_changed).
 */
export type QuestionChange = {
  /** Empty: a different set of questions on the same weak spots. */
  note: string;
};

/** api/sample_data.py */
export type Skill = {
  name: string;
  level: "basic" | "working" | "expert";
};

export type BenchMember = {
  id: string;
  name: string;
  title: string;
  seniority: "junior" | "mid" | "senior";
  skills: Skill[];
  /** ISO date, e.g. "2026-11-20". */
  available_from: string;
  current_project: string;
};

export type Candidate = {
  id: string;
  /** Personal details: shown to the user, never given to the Candidate Finder for ranking. */
  name: string;
  location: string;
  headline: string;
  years_experience: number;
  skills: Skill[];
  experience_summary: string;
};

/** api/agents/candidate_finder.py */
/** How well a Candidate's skills fit the Focus Role (not the Interview's Fit / Not a fit). */
export type RankingLevel = "strong" | "good" | "partial";

export type RankedCandidate = {
  rank: number;
  candidate: Candidate;
  /** Null for the Placeholder Candidate: it is written for the role, not ranked against it. */
  ranking_level: RankingLevel | null;
  strength: string;
  risk: string;
  /** A stand-in written for the Focus Role, not a sample Candidate; always ranked last. */
  is_placeholder: boolean;
};

/** Shown on the Placeholder Candidate's card, word for word from docs/requirements.md §5.5. */
export const PLACEHOLDER_LABEL =
  "Placeholder: no Candidate in the sample pool fits this role. In practice, applicants would apply against this role.";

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

/** api/kickoff_summary.py */
export type TeamRole = {
  title: string;
  count: number;
  is_focus_role: boolean;
};

export type KickoffSummary = {
  project: string;
  needs: ProjectNeed[];
  technology: string;
  duration: string;
  team_size: number;
  team: TeamRole[];
  focus_role: string;
  /** True when the user ended the Run without hiring: nobody fills the Focus Role. */
  focus_role_open: boolean;
  filled_by: string;
  filled_how: string;
  /** Every Interview, when there was more than one or the Focus Role is still open. */
  interviews: string[];
  /** ISO date the Focus Role is filled from; null while it is still open. */
  start_date: string | null;
  /** The sentence after the start date. */
  start_note: string;
  onboarding_notes: string[];
  /** Only for a Close Match assigned with training. */
  training_notes: string[];
  risk_notes: string[];
  /** Computed on the server: the whole summary as Markdown, for display, Copy and print. */
  markdown: string;
};

/** api/tool_steps.py */
export type ToolStep = {
  tool: string;
  phase: "call" | "result";
  detail: string;
};

/** api/run_state.py: BRIEF_MAX_CHARS */
export const BRIEF_MAX_CHARS = 20_000;

/** api/run_state.py: InterviewScore, the user's 1–5 score for one answer. */
export type InterviewScore = 1 | 2 | 3 | 4 | 5;

/** api/agents/interviewer.py: FIT_THRESHOLD, an Interview average at or above this is labelled Fit. */
export const FIT_THRESHOLD = 3.5;

/** api/run_state.py: BenchMemberDecision, what the user decided about a matched Bench Member. */
export type BenchMemberDecision = "assign" | "look_at_candidates";

/** api/run_state.py: InterviewDecision, what the user decided after an Interview. */
export type InterviewDecision = "hire" | "end_run";

/** api/run_state.py: a finished Interview whose Candidate wasn't hired. */
export type EarlierInterview = {
  candidate_id: string;
  interview_questions: InterviewQuestions;
  /** Every answer scored, in question order. */
  interview_scores: InterviewScore[];
};

/** api/run_state.py */
export type Brief = {
  text: string;
};

export type Run = {
  brief: Brief;
  /** Human Gate: the Project Reader's one question about a thin Brief, and the answer. */
  follow_up: FollowUp | null;
  project_reading: ProjectReading | null;
  technology_options: TechnologyOptions | null;
  /** Human Gate: questions about the options (at most 3); only the last may be unanswered. */
  technology_questions: TechnologyQuestion[];
  /** Human Gate: the option the user picked as it is... */
  picked_option: TechnologyOption | null;
  /** ...or one they edited or wrote, which the Tech Advisor checks before planning. */
  own_option: OwnTechnologyOption | null;
  /** The Tech Advisor's check of the client's chosen technology, or of the user's option. */
  technology_check: TechnologyCheck | null;
  technology_plan: TechnologyPlan | null;
  technology_plan_review: TechnologyPlanReview | null;
  /** The Reviewer's failed check that sent the Technology Plan back, at most once. */
  technology_plan_send_back: TechnologyPlanReview | null;
  /** Human Gate: the role the user chose to staff (the Focus Role); the Tech Advisor's
   * recommendation stays in technology_plan.focus_role. */
  chosen_role: string | null;
  bench_match: BenchMatch | null;
  /** Human Gate: what the user decided about a matched (Strong or Close) Bench Member. */
  bench_member_decision: BenchMemberDecision | null;
  ranked_candidates: RankedCandidate[] | null;
  /** Interviews finished before the current one, oldest first. */
  earlier_interviews: EarlierInterview[];
  /** Human Gate: the id of the Candidate the user chose to interview. */
  candidate_to_interview: string | null;
  interview_questions: InterviewQuestions | null;
  interview_questions_review: InterviewQuestionsReview | null;
  /** The Reviewer's failed check that sent the questions back, at most once. */
  interview_questions_send_back: InterviewQuestionsReview | null;
  /** Human Gate: the user asked for different questions, at most once per Candidate;
   * cleared with the Interview. */
  question_change: QuestionChange | null;
  /** Set by the server once the Interviewer has changed the questions as asked; a second
   * request for the same Candidate is never applied. Cleared with the Interview. */
  questions_changed: boolean;
  /** Human Gate: the user's score for each question, in question order (null: not scored). */
  interview_scores: (InterviewScore | null)[] | null;
  /** Human Gate: what the user decided after the Interview. */
  interview_decision: InterviewDecision | null;
  kickoff_summary: KickoffSummary | null;
};

/** api/events.py */
export type StepEvent = { type: "step"; agent: AgentName; message: string };
export type HandoffEvent = { type: "handoff"; to: HandoffTarget; reason: string };
/** The Reviewer sending work back to the agent that made it: that agent's handoff. */
export type SendBackEvent = {
  type: "send_back";
  to: AgentName;
  /** What is sent back, e.g. "the Technology Plan". */
  work: string;
  failed_items: ChecklistItem[];
};
export type ToolStepEvent = { type: "tool"; agent: AgentName; step: ToolStep };
export type ChecklistEvent = {
  type: "checklist";
  agent: AgentName;
  title: string;
  items: ChecklistItem[];
  /** A re-check after a send-back still failed: its concerns go to the Kickoff Summary. */
  concerns_carried: boolean;
};
/** A point where the Run stops and waits for the user. */
export type HumanGate = {
  kind:
    | "answer_follow_up"
    | "pick_technology_option"
    | "choose_role"
    | "decide_bench_match"
    | "choose_candidate"
    | "interview";
  prompt: string;
};

/** The Run state after an agent finished, mid-request: kept so Retry doesn't redo work. */
export type RunProgressEvent = { type: "progress"; run: Run };
export type RunUpdateEvent = { type: "run"; run: Run; human_gate: HumanGate | null };
/** `budget_used_up`: the demo budget is gone; shown as a calm notice with no Retry. */
export type ErrorEvent = { type: "error"; message: string; budget_used_up: boolean };

export type SidePanelEvent =
  | StepEvent
  | HandoffEvent
  | SendBackEvent
  | ToolStepEvent
  | ChecklistEvent;
export type StreamEvent = SidePanelEvent | RunProgressEvent | RunUpdateEvent | ErrorEvent;

/** api/sample_data.py */
export type SampleBrief = {
  id: string;
  title: string;
  technology: TechnologyStatus;
  /** Product details (a project description) or technical details only (a role posting). */
  brief_kind: "product" | "technical";
  /** The staffing outcome the sample shows: a Bench Member, or hiring a Candidate. */
  staffing_path: "bench" | "hiring";
  text: string;
};

export type RunRequest = {
  run: Run;
};
