import { Check, Minus } from "lucide-react";
import type { HumanGate, Run } from "../api/types";
import type { RunStatus } from "../runReducer";

type Props = {
  run: Run | null;
  status: RunStatus;
  humanGate: HumanGate | null;
  /** Open a step's finished stages and scroll to the first, given their ids in page order. */
  onOpenStep: (stageIds: string[]) => void;
};

type StepStatus = "completed" | "current" | "skipped" | "upcoming";

type StepDef = {
  id: string;
  label: string;
  shortLabel: string;
  /** The stages that make up this step, in page order. */
  stageIds: string[];
  stepStatus: StepStatus;
  hint?: string;
};

const BRIEF_STAGES = ["stage-brief", "stage-follow-up", "stage-project-reading"];
const TECHNOLOGY_PLAN_STAGES = ["stage-tech-options", "stage-tech-check", "stage-tech-plan"];
const STAFFING_STAGES = ["stage-bench", "candidates"];

function deriveSteps(run: Run | null, humanGate: HumanGate | null): StepDef[] {
  if (!run) {
    return [
      { id: "brief", label: "Brief", shortLabel: "Brief", stageIds: BRIEF_STAGES, stepStatus: "current" },
      { id: "technology-plan", label: "Tech Plan", shortLabel: "Plan", stageIds: TECHNOLOGY_PLAN_STAGES, stepStatus: "upcoming" },
      { id: "staffing", label: "Bench / Candidates", shortLabel: "Staffing", stageIds: STAFFING_STAGES, stepStatus: "upcoming" },
      { id: "interview", label: "Interview", shortLabel: "Interview", stageIds: ["stage-interview"], stepStatus: "upcoming" },
      { id: "kickoff", label: "Kickoff", shortLabel: "Kickoff", stageIds: ["kickoff-summary"], stepStatus: "upcoming" },
    ];
  }

  const finished = run.kickoff_summary !== null;
  const briefDone = run.project_reading !== null;
  const technologyPlanDone = run.chosen_role !== null;
  const assignedFromBench = run.bench_member_decision === "assign";
  const staffingDone = assignedFromBench || run.candidate_to_interview !== null || finished;
  const interviewDone = run.interview_decision !== null || (finished && !assignedFromBench);

  const briefStatus: StepStatus =
    humanGate?.kind === "answer_follow_up" || !briefDone ? "current" : "completed";

  const technologyPlanStatus: StepStatus = !briefDone
    ? "upcoming"
    : technologyPlanDone
      ? "completed"
      : "current";

  const staffingStatus: StepStatus = !technologyPlanDone
    ? "upcoming"
    : staffingDone && humanGate?.kind !== "choose_candidate" && humanGate?.kind !== "decide_bench_match"
      ? "completed"
      : "current";

  const interviewStatus: StepStatus = assignedFromBench
    ? "skipped"
    : !technologyPlanDone || !run.candidate_to_interview
      ? finished
        ? "skipped"
        : "upcoming"
      : interviewDone && humanGate?.kind !== "interview"
        ? "completed"
        : "current";

  const kickoffStatus: StepStatus = finished ? "current" : "upcoming";

  return [
    {
      id: "brief",
      label: "Brief",
      shortLabel: "Brief",
      stageIds: BRIEF_STAGES,
      stepStatus: briefStatus,
    },
    {
      id: "technology-plan",
      label: "Tech Plan",
      shortLabel: "Plan",
      stageIds: TECHNOLOGY_PLAN_STAGES,
      stepStatus: technologyPlanStatus,
    },
    {
      id: "staffing",
      label: "Bench / Candidates",
      shortLabel: "Staffing",
      stageIds: STAFFING_STAGES,
      stepStatus: staffingStatus,
    },
    {
      id: "interview",
      label: "Interview",
      shortLabel: "Interview",
      stageIds: ["stage-interview"],
      stepStatus: interviewStatus,
      hint: assignedFromBench ? "Filled from Bench" : undefined,
    },
    {
      id: "kickoff",
      label: "Kickoff",
      shortLabel: "Kickoff",
      stageIds: ["kickoff-summary"],
      stepStatus: kickoffStatus,
    },
  ];
}

/** Sticky top 5-stage pipeline stepper + locked Run Context Strip (Technology & Focus Role). */
export function RunStepper({ run, status, humanGate, onOpenStep }: Props) {
  const steps = deriveSteps(run, humanGate);
  const chosenTechnology =
    run?.technology_plan?.technology ??
    run?.picked_option?.name ??
    run?.own_option?.name ??
    run?.project_reading?.technology.chosen_technology ??
    null;
  const focusRole = run?.chosen_role ?? null;
  const isRunning = status === "running";

  return (
    <nav
      aria-label="Run stages"
      className="border-b border-hairline bg-paper/95 backdrop-blur-sm print:hidden"
    >
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6 sm:py-2.5">
        <ol className="flex min-w-0 flex-nowrap items-center gap-x-1 overflow-x-auto sm:flex-wrap sm:gap-x-2 sm:overflow-visible">
          {steps.map((step, index) => {
            const isCurrent = step.stepStatus === "current";
            const isCompleted = step.stepStatus === "completed";
            const isSkipped = step.stepStatus === "skipped";
            const clickable = run !== null && (isCompleted || isCurrent);

            const content = (
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
                <span
                  className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums transition-colors sm:size-5 sm:text-[11px] ${
                    isCompleted
                      ? "bg-emerald-subtle text-emerald ring-1 ring-emerald-border"
                      : isCurrent
                        ? "bg-petrol text-paper"
                        : isSkipped
                          ? "bg-rail text-ink-muted"
                          : "border border-hairline bg-canvas text-ink-muted"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="size-2.5 stroke-[2.5] sm:size-3" aria-hidden />
                  ) : isSkipped ? (
                    <Minus className="size-2.5 sm:size-3" aria-hidden />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={`text-[11px] sm:text-[13px] ${
                    isCurrent
                      ? "font-semibold text-ink"
                      : isCompleted
                        ? "font-medium text-ink-secondary"
                        : "font-normal text-ink-muted"
                  } ${isSkipped ? "line-through decoration-ink-muted/50" : ""}`}
                >
                  <span className="hidden sm:inline">{step.label}</span>
                  <span className="sm:hidden">{step.shortLabel}</span>
                </span>
                {isCurrent && isRunning && (
                  <span
                    className="size-1.5 rounded-full bg-petrol animate-pulse motion-reduce:animate-none"
                    aria-hidden
                  />
                )}
              </span>
            );

            return (
              <li key={step.id} className="flex shrink-0 items-center gap-1 sm:gap-2">
                {clickable ? (
                  <button
                    type="button"
                    aria-current={isCurrent ? "step" : undefined}
                    title={step.hint}
                    onClick={() => onOpenStep(step.stageIds)}
                    className="rounded-md px-1 py-1 transition-colors hover:bg-rail sm:px-1.5"
                  >
                    {content}
                  </button>
                ) : (
                  <span
                    aria-current={isCurrent ? "step" : undefined}
                    title={step.hint}
                    className="px-1 py-1 sm:px-1.5"
                  >
                    {content}
                  </span>
                )}
                {index < steps.length - 1 && (
                  <span
                    className={`hidden h-px w-4 sm:block ${
                      isCompleted ? "bg-emerald-border" : "bg-hairline"
                    }`}
                    aria-hidden
                  />
                )}
              </li>
            );
          })}
        </ol>

        {(chosenTechnology || focusRole) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {chosenTechnology && (
              <span
                title={chosenTechnology}
                className="inline-flex h-7 max-w-[260px] items-center gap-1.5 rounded-md border border-hairline bg-canvas px-2.5 text-ink-secondary"
              >
                <span className="shrink-0 whitespace-nowrap font-medium text-ink-muted">Technology</span>
                <span className="truncate font-medium text-ink">{chosenTechnology}</span>
              </span>
            )}
            {focusRole && (
              <span
                title={focusRole}
                className="inline-flex h-7 max-w-[260px] items-center gap-1.5 rounded-md border border-petrol-border bg-petrol-subtle px-2.5 text-petrol"
              >
                <span className="shrink-0 whitespace-nowrap font-medium text-petrol/80">
                  Focus Role
                </span>
                <span className="truncate font-semibold">{focusRole}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
