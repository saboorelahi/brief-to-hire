import {
  ArrowRight,
  Check,
  CircleCheck,
  Code2,
  Compass,
  FileDown,
  FileText,
  Hand,
  Scale,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import type { SampleBrief } from "../api/types";
import { Badge, Button } from "./ui";

/** Borderless tonal surface for internal grouping — prevents "boxes inside boxes". */
function TonalBlock({
  tone = "canvas",
  className = "",
  children,
}: {
  tone?: "canvas" | "rail" | "petrol" | "gate" | "emerald";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    canvas: "bg-canvas",
    rail: "bg-rail/65",
    petrol: "bg-petrol-subtle/75 text-petrol",
    gate: "bg-gate-subtle/80 text-gate",
    emerald: "bg-emerald-subtle/80 text-emerald",
  };
  return <div className={`rounded-xl p-4 ${tones[tone]} ${className}`}>{children}</div>;
}

/** Skill chip with optional proficiency level and semantic highlight. */
function SkillChip({
  name,
  level,
  tone = "neutral",
}: {
  name: string;
  level?: string;
  tone?: "neutral" | "matched" | "gap" | "accent";
}) {
  const styles = {
    neutral: "bg-paper text-ink-secondary ring-1 ring-hairline",
    matched: "bg-emerald-subtle text-emerald ring-1 ring-emerald-border/75",
    gap: "bg-gate-subtle text-gate ring-1 ring-gate-border/75",
    accent: "bg-petrol-subtle text-petrol ring-1 ring-petrol-border/75",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${styles[tone]}`}
    >
      <span>{name}</span>
      {level && <span className="font-normal opacity-75">{level}</span>}
    </span>
  );
}

/** Accessible segmented toggle control for switching modes, paths, or compact option sets. */
function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`inline-flex flex-wrap rounded-xl bg-rail/85 p-1 ${className}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition-[background-color,color,box-shadow] duration-150 sm:text-[13px] ${
              selected
                ? "bg-paper text-ink shadow-[0_1px_2px_rgba(15,26,43,0.08)]"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

type Props = {
  samples: SampleBrief[];
  loadingSamples: boolean;
  samplesError: string | null;
  onReloadSamples: () => void;
  onStartBlank: () => void;
  onPreviewSample: (sample: SampleBrief) => void;
};

type PathKey = "open" | "chosen";

type PreviewStep = {
  stage: string;
  summary: string;
  decision?: boolean;
  skipped?: boolean;
};

const PATH_PREVIEWS: Record<
  PathKey,
  {
    briefTitle: string;
    briefSummary: string;
    outcomeLabel: string;
    steps: PreviewStep[];
  }
> = {
  open: {
    briefTitle: "Grocery delivery app",
    briefSummary:
      "12 neighbourhood stores need mobile ordering, live delivery tracking, and store dispatch in four months. The client wants advice on technology.",
    outcomeLabel: "Technology open · Hiring path",
    steps: [
      {
        stage: "Share the Brief",
        summary: "Breaks down what the project needs and the skills required to build it.",
      },
      {
        stage: "Agree on the Technology Plan",
        summary: "Compares clear technology options, checks the plan for gaps, and suggests the key Focus Role.",
        decision: true,
      },
      {
        stage: "Check your internal Bench first",
        summary: "Looks across your available team members within the next 30 days before searching outside.",
      },
      {
        stage: "Find & interview Candidates",
        summary: "Ranks outside Candidates on skills alone and prepares 10 tailored questions with Sample Answers.",
        decision: true,
      },
      {
        stage: "Download the Kickoff Summary",
        summary: "Creates a clean one-page summary with the plan, hiring outcome, and first-day notes.",
      },
    ],
  },
  chosen: {
    briefTitle: "Clinic booking portal",
    briefSummary:
      "5 physiotherapy clinics need patient booking, intake forms, and therapist calendars. The client already chose React, Django, and PostgreSQL.",
    outcomeLabel: "Technology chosen · Bench path",
    steps: [
      {
        stage: "Share the Brief",
        summary: "Extracts the clinic's needs and confirms the technology the client already picked.",
      },
      {
        stage: "Review the Technology Plan",
        summary: "Checks the client's choice for risks, outlines the team roles, and recommends a Focus Role.",
        decision: true,
      },
      {
        stage: "Match from your internal Bench",
        summary: "Finds a ready team member (or a Close Match with training notes) and shows their start date.",
        decision: true,
      },
      {
        stage: "External Interview",
        summary: "Skipped automatically when you assign a Bench Member — internal staff are never interviewed.",
        skipped: true,
      },
      {
        stage: "Download the Kickoff Summary",
        summary: "Creates a one-page kickoff sheet with start date, onboarding notes, and remaining roles.",
      },
    ],
  },
};

type StageWalkthrough = {
  id: string;
  stepNumber: number;
  label: string;
  title: string;
  hasDecision: boolean;
  summary: string;
  humanRole: string;
  previewLabel: string;
  previewKind: "brief" | "plan" | "bench" | "interview" | "kickoff";
};

const WORKFLOW_STAGES: StageWalkthrough[] = [
  {
    id: "brief",
    stepNumber: 1,
    label: "Share the Brief",
    title: "Start from product details or technical details only",
    hasDecision: true,
    summary:
      "Paste a product Brief, drop in technical details or a role posting with no product context, or pick a sample Brief. The app maps the needs and skills, and detects whether technology is already chosen or still open.",
    humanRole:
      "If the Brief is too short to plan from, the app pauses and asks you one quick follow-up question before moving forward.",
    previewLabel: "Project breakdown",
    previewKind: "brief",
  },
  {
    id: "plan",
    stepNumber: 2,
    label: "Technology Plan",
    title: "Compare options, double-check the plan, and pick the Focus Role",
    hasDecision: true,
    summary:
      "If the technology is open, you get clear options with pros and trade-offs — and you can ask up to three follow-up questions, tweak an option, or write your own. Every Technology Plan is automatically double-checked for missing roles or blind spots.",
    humanRole:
      "You choose the technology direction (which you can still change before team search starts) and pick which role to staff first.",
    previewLabel: "Quality check & role choice",
    previewKind: "plan",
  },
  {
    id: "bench",
    stepNumber: 3,
    label: "Check the Bench",
    title: "Look at your own available people before hiring outside",
    hasDecision: true,
    summary:
      "Before opening an external search, the app checks internal Bench Members available within 30 days. It clearly labels whether someone is a Strong Match, a Close Match who needs light training on a specific skill, or No Match.",
    humanRole:
      "You decide whether to assign the Bench Member right away or look at outside Candidates instead. Bench Members are never put through an Interview.",
    previewLabel: "Internal Bench result",
    previewKind: "bench",
  },
  {
    id: "interview",
    stepNumber: 4,
    label: "Interview Candidates",
    title: "Review Candidates fairly and score every answer yourself",
    hasDecision: true,
    summary:
      "When you hire externally, Candidates are ranked strictly on skills and project fit — names and locations are hidden during ranking to keep it fair. You then get 10 targeted interview questions with Sample Answers focused on areas to verify.",
    humanRole:
      "You pick whom to interview, score each answer from 1 to 5 yourself alongside a helpful Fit guide, and decide whether to hire, interview someone else, or keep the role open.",
    previewLabel: "Fair ranking & scoring",
    previewKind: "interview",
  },
  {
    id: "kickoff",
    stepNumber: 5,
    label: "Kickoff Summary",
    title: "Walk away with a one-page Kickoff Summary",
    hasDecision: false,
    summary:
      "Every Run finishes with a clean, executive one-page summary bringing together the project needs, chosen technology, timeline, who is filling the Focus Role, first-day onboarding guidance, and any open risks to watch.",
    humanRole:
      "Copy the full text in one click or save a print-ready one-page PDF to share immediately with your team or hiring stakeholders.",
    previewLabel: "Ready-to-share one-pager",
    previewKind: "kickoff",
  },
];

const DELIVERABLES = [
  "A structured Technology Plan with team size, timeline, and roles",
  "An internal Bench check showing start dates and any training needs",
  "A fair, skills-first Candidate shortlist and 10-question Interview guide",
  "A print-ready one-page Kickoff Summary you can copy or save as PDF",
] as const;

const FAIRNESS_PRINCIPLES = [
  {
    icon: UserCheck,
    title: "Check your own team first",
    body: "You always see who on your internal Bench can start within 30 days — along with any small skill gaps — before spending time recruiting externally.",
  },
  {
    icon: ShieldCheck,
    title: "Skills-first, blind Candidate ranking",
    body: "External Candidates are ranked purely on relevant skills, experience, strengths, and risks. Names and locations are kept out of the ranking step.",
  },
  {
    icon: Scale,
    title: "Built-in quality double-checks",
    body: "Both the Technology Plan and Interview questions are automatically reviewed against a checklist. If anything looks weak, it gets revised before reaching you.",
  },
  {
    icon: Hand,
    title: "You make every important call",
    body: "The app prepares options, questions, and Sample Answers — while you decide the technology, the Focus Role, internal assignment, 1–5 Interview scores, and final hire.",
  },
] as const;

function StagePreview({ kind }: { kind: StageWalkthrough["previewKind"] }) {
  switch (kind) {
    case "brief":
      return (
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-ink">Project needs found</span>
            <Badge tone="petrol">Technology open</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-paper p-3">
              <div className="font-medium text-ink">Customer mobile ordering</div>
              <div className="mt-2 flex flex-wrap gap-1">
                <SkillChip name="Mobile UI" />
                <SkillChip name="Online payments" />
              </div>
            </div>
            <div className="rounded-lg bg-paper p-3">
              <div className="font-medium text-ink">Live delivery tracking</div>
              <div className="mt-2 flex flex-wrap gap-1">
                <SkillChip name="Backend APIs" />
                <SkillChip name="Live maps" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-paper px-3 py-2 text-ink-secondary">
            <CircleCheck className="size-3.5 shrink-0 text-emerald" aria-hidden />
            <span>
              Suggests technology options when open, or checks chosen technology directly
            </span>
          </div>
        </div>
      );

    case "plan":
      return (
        <div className="space-y-3 text-xs">
          <div className="rounded-lg bg-paper p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink">Automatic plan review</span>
              <Badge tone="emerald">Checked</Badge>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-ink-secondary">
              <li className="flex items-center gap-2">
                <CircleCheck className="size-3.5 shrink-0 text-emerald" aria-hidden />
                <span>Every project need is covered by a team role</span>
              </li>
              <li className="flex items-center gap-2">
                <CircleCheck className="size-3.5 shrink-0 text-emerald" aria-hidden />
                <span>Recommended Focus Role matches the biggest project need</span>
              </li>
            </ul>
          </div>
          <div className="rounded-lg bg-gate-subtle/80 px-3 py-2.5 text-gate">
            Any unresolved risks are flagged clearly and carried into the final Kickoff Summary.
          </div>
        </div>
      );

    case "bench":
      return (
        <div className="space-y-3 text-xs">
          <div className="rounded-lg bg-paper p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-ink">Bench Member · Full-Stack Engineer</div>
                <div className="text-ink-muted">Available within 30 days · Ready to assign</div>
              </div>
              <Badge tone="gate">Close Match</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <SkillChip name="React" level="Strong" tone="matched" />
              <SkillChip name="PostgreSQL" level="Strong" tone="matched" />
              <SkillChip name="Django" level="Light training" tone="gap" />
            </div>
          </div>
          <div className="rounded-lg bg-paper px-3 py-2 text-ink-secondary">
            Choose to assign and train internally, or look at outside Candidates instead.
          </div>
        </div>
      );

    case "interview":
      return (
        <div className="space-y-3 text-xs">
          <div className="flex items-center gap-2 rounded-lg bg-petrol-subtle/80 px-3 py-2 text-petrol">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span className="font-medium">
              Blind ranking active — names &amp; locations hidden during shortlist
            </span>
          </div>
          <div className="rounded-lg bg-paper p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink">Your 1–5 Interview scores</span>
              <Badge tone="emerald">3.8 / 5.0 · Fit</Badge>
            </div>
            <div className="flex items-center justify-between gap-2 text-ink-secondary">
              <span>Q1 · Handling offline order updates</span>
              <div className="flex items-center gap-1 font-mono text-[11px]">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={`flex size-6 items-center justify-center rounded ${
                      n === 4
                        ? "bg-obsidian font-semibold text-paper"
                        : "bg-canvas text-ink-muted"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-ink-muted">
              Sample Answers help you evaluate each reply — the hiring decision is always yours.
            </p>
          </div>
        </div>
      );

    case "kickoff":
      return (
        <div className="space-y-3 text-xs">
          <div className="overflow-hidden rounded-lg bg-paper">
            <div className="flex items-center justify-between bg-obsidian px-3.5 py-2.5 text-paper">
              <span className="font-semibold">Kickoff Summary</span>
              <span className="inline-flex items-center gap-1 rounded bg-paper/15 px-2 py-0.5 text-[11px]">
                <FileDown className="size-3" aria-hidden />
                1-page PDF
              </span>
            </div>
            <div className="grid grid-cols-2 gap-px bg-hairline-subtle">
              <div className="bg-paper p-2.5">
                <div className="text-[11px] text-ink-muted">Focus Role</div>
                <div className="mt-0.5 font-semibold text-ink">Senior Full-Stack Engineer</div>
              </div>
              <div className="bg-paper p-2.5">
                <div className="text-[11px] text-ink-muted">Staffing outcome</div>
                <div className="mt-0.5 font-semibold text-emerald">Assigned from Bench</div>
              </div>
              <div className="bg-paper p-2.5">
                <div className="text-[11px] text-ink-muted">Technology</div>
                <div className="mt-0.5 font-medium text-ink">React · Django · Postgres</div>
              </div>
              <div className="bg-paper p-2.5">
                <div className="text-[11px] text-ink-muted">First-day notes</div>
                <div className="mt-0.5 font-medium text-ink">Onboarding &amp; key risks</div>
              </div>
            </div>
          </div>
        </div>
      );
  }
}

export function LandingPage({
  samples,
  loadingSamples,
  samplesError,
  onReloadSamples,
  onStartBlank,
  onPreviewSample,
}: Props) {
  const [selectedPath, setSelectedPath] = useState<PathKey>("open");
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  // The hero preview shows the two product-details samples: the hiring and the Bench path.
  const openSample =
    samples.find((item) => item.brief_kind === "product" && item.staffing_path === "hiring") ??
    null;
  const chosenSample =
    samples.find((item) => item.brief_kind === "product" && item.staffing_path === "bench") ??
    null;
  const activeSample = selectedPath === "open" ? openSample : chosenSample;
  const preview = PATH_PREVIEWS[selectedPath];
  const activeStage = WORKFLOW_STAGES[activeStageIndex];

  return (
    <div>
      {/* Band 1: Mineral Canvas — Hero + Interactive Two-Path Preview */}
      <section className="border-b border-hairline bg-canvas">
        <div className="mx-auto grid max-w-[1280px] items-start gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12 lg:py-14">
          <div className="space-y-6 lg:pt-2">
            <h1 className="max-w-[18ch] text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-balance text-ink sm:text-4xl lg:text-[2.65rem]">
              Turn a Brief into a Technology Plan and a staffed role.
            </h1>

            <p className="max-w-[54ch] text-base leading-relaxed text-ink-secondary">
              Use Brief-to-Hire two ways: start from product details, or paste technical and role
              details only. Walk through every step from agreeing on the Technology Plan to checking
              your internal Bench first, interviewing Candidates fairly, and downloading a one-page
              Kickoff Summary.
            </p>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Two ways to start
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-paper p-3.5 ring-1 ring-hairline/85">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Compass className="size-4 shrink-0 text-petrol" aria-hidden />
                    <span>Start from product details</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    Describe what needs to be built — even with no technology decided — to get
                    technology options, team roles, and staffing.
                  </p>
                </div>
                <div className="rounded-xl bg-paper p-3.5 ring-1 ring-hairline/85">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Code2 className="size-4 shrink-0 text-petrol" aria-hidden />
                    <span>Start from technical details only</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    Paste a technical role posting or skill list with no product story to check the
                    technology, search your Bench, and prepare Interviews.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" size="lg" onClick={onStartBlank}>
                <FileText className="size-4" aria-hidden />
                Start a Run
              </Button>
              {activeSample ? (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => onPreviewSample(activeSample)}
                >
                  Try an example
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : loadingSamples ? (
                <Button variant="secondary" size="lg" disabled>
                  Try an example
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
              ) : samplesError ? (
                <Button variant="secondary" size="lg" onClick={onReloadSamples}>
                  Retry loading examples
                </Button>
              ) : null}
            </div>
            {!activeSample && !loadingSamples && samplesError && (
              <p role="alert" className="text-xs text-crimson">
                {samplesError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-petrol" aria-hidden />
                Uses made-up sample people · No sign-in needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Hand className="size-3.5 text-gate" aria-hidden />
                You approve every key decision
              </span>
            </div>
          </div>

          {/* Interactive Run Path Preview */}
          <div className="surface-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline-subtle px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-sm font-semibold text-ink">See how a Run adapts</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Switch between an external hire and an internal Bench match.
                </p>
              </div>
              <SegmentedControl
                label="Choose Run path to preview"
                value={selectedPath}
                onChange={setSelectedPath}
                options={[
                  { value: "open", label: "Hiring path" },
                  { value: "chosen", label: "Bench path" },
                ]}
              />
            </div>

            <div className="space-y-4 p-5 sm:p-5">
              <TonalBlock tone="canvas" className="space-y-1.5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{preview.briefTitle}</span>
                  <Badge tone={selectedPath === "chosen" ? "emerald" : "petrol"}>
                    {preview.outcomeLabel}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">{preview.briefSummary}</p>
              </TonalBlock>

              <ol className="relative space-y-2.5 pl-7">
                <span
                  aria-hidden
                  className="absolute bottom-3 left-[11px] top-3 w-px bg-hairline"
                />
                {preview.steps.map((step, index) => (
                  <li key={step.stage} className="relative">
                    <span
                      aria-hidden
                      className={`absolute -left-7 top-0.5 flex size-[22px] items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums ${
                        step.skipped
                          ? "bg-rail text-ink-muted"
                          : step.decision
                            ? "bg-gate-subtle text-gate ring-1 ring-gate-border/80"
                            : "bg-petrol-subtle text-petrol ring-1 ring-petrol-border/80"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`text-sm font-semibold ${
                          step.skipped ? "text-ink-muted line-through" : "text-ink"
                        }`}
                      >
                        {step.stage}
                      </span>
                      {step.decision && <Badge tone="gate">Human Gate</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                      {step.summary}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="border-t border-hairline-subtle pt-3 text-xs text-ink-muted">
                Every decision, tool search, and quality check stays visible live once you start.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Pure White — Interactive 5-Step Walkthrough */}
      <section id="how-it-works" className="scroll-mt-20 border-b border-hairline bg-paper">
        <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-[60ch] space-y-2">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-balance text-ink sm:text-[1.75rem]">
              How it works, step by step
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
              Click any step below to see what happens and where you step in to decide.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Workflow steps"
            className="grid gap-2 rounded-2xl bg-canvas p-2 sm:grid-cols-5"
          >
            {WORKFLOW_STAGES.map((stage, index) => {
              const active = index === activeStageIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`walkthrough-panel-${stage.id}`}
                  onClick={() => setActiveStageIndex(index)}
                  className={`group flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-left transition-[background-color,box-shadow,color] duration-150 ${
                    active
                      ? "bg-paper text-ink shadow-[0_1px_3px_rgba(15,26,43,0.08)]"
                      : "text-ink-secondary hover:bg-rail/70 hover:text-ink"
                  }`}
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums ${
                      active
                        ? "bg-petrol text-paper"
                        : "bg-paper text-ink-muted group-hover:text-ink"
                    }`}
                  >
                    {stage.stepNumber}
                  </span>
                  <span className="min-w-0 text-sm font-semibold leading-snug">{stage.label}</span>
                </button>
              );
            })}
          </div>

          <div
            id={`walkthrough-panel-${activeStage.id}`}
            role="tabpanel"
            key={activeStage.id}
            className="animate-stage-enter grid gap-6 rounded-2xl bg-canvas p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10 lg:p-8"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl">
                  {activeStage.title}
                </h3>
                {activeStage.hasDecision ? (
                  <Badge tone="gate">Human Gate</Badge>
                ) : (
                  <Badge tone="emerald">Final output</Badge>
                )}
              </div>

              <p className="max-w-[58ch] text-sm leading-relaxed text-ink-secondary">
                {activeStage.summary}
              </p>

              <TonalBlock tone={activeStage.hasDecision ? "gate" : "emerald"} className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  {activeStage.hasDecision ? (
                    <Hand className="size-3.5 shrink-0" aria-hidden />
                  ) : (
                    <Check className="size-3.5 shrink-0" aria-hidden />
                  )}
                  <span>
                    {activeStage.hasDecision ? "Where you decide" : "What you take away"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{activeStage.humanRole}</p>
              </TonalBlock>
            </div>

            <div className="self-start space-y-4 rounded-xl bg-rail/75 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">{activeStage.previewLabel}</span>
                <span className="text-[11px] text-ink-muted">Example view</span>
              </div>
              <StagePreview kind={activeStage.previewKind} />
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Soft Petrol Tint — Fair Hiring & Clear Decisions */}
      <section
        id="fair-hiring"
        className="scroll-mt-20 border-b border-hairline bg-petrol-subtle/50"
      >
        <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] lg:gap-14">
          <div className="space-y-6">
            <div className="space-y-2.5">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-balance text-ink sm:text-[1.75rem]">
                Built for fair hiring and clear decisions
              </h2>
              <p className="max-w-[46ch] text-sm leading-relaxed text-ink-secondary">
                Designed so HR teams, hiring managers, and project leads can follow every step in
                plain English — with full visibility once a Run begins.
              </p>
            </div>

            <div className="surface-card space-y-3 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-ink">What you finish with</h3>
              <ul className="space-y-2.5 text-sm text-ink-secondary">
                {DELIVERABLES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ul className="divide-y divide-petrol-border/50">
            {FAIRNESS_PRINCIPLES.map((rule) => {
              const Icon = rule.icon;
              return (
                <li key={rule.title} className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-paper text-petrol shadow-[0_1px_2px_rgba(15,26,43,0.06)]">
                    <Icon className="size-4" aria-hidden />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-[15px] font-semibold text-ink">{rule.title}</h3>
                    <p className="max-w-[56ch] text-sm leading-relaxed text-ink-secondary">
                      {rule.body}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Band 4: Deep Obsidian Navy — Full-Width Closing Launch Band */}
      <section className="bg-obsidian text-paper">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-6 px-4 py-12 sm:px-6 sm:py-14 lg:flex-row lg:items-center">
          <div className="max-w-[54ch] space-y-2">
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-paper sm:text-2xl">
              Walk through a complete Run in minutes.
            </h2>
            <p className="text-sm leading-relaxed text-paper/80">
              Start with your own made-up product Brief, paste technical details only, or pick one
              of the sample Briefs on the next screen.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartBlank}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-paper px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-canvas"
          >
            <FileText className="size-4" aria-hidden />
            Start a Run
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </section>
    </div>
  );
}
