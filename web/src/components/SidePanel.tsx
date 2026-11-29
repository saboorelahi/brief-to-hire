import {
  ArrowRight,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  CornerDownRight,
  EyeOff,
  Flag,
  Hand,
  Loader2,
  Undo2,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { HandoffTarget, SidePanelEvent } from "../api/types";
import { concernText } from "./ReviewerNotes";
import { Badge, scrollToElement } from "./ui";

type Props = {
  events: SidePanelEvent[];
  running: boolean;
  /** Set when the Run is stopped at a Human Gate, saying what the user should do. */
  waitingFor: string | null;
  /** Set when the Run has ended with its Kickoff Summary. */
  finished: boolean;
  /** Set when an agent's LLM call failed and the Run stopped with an error. */
  failed?: boolean;
  /** Allows the user to hide the Agent Activity panel for a cleaner workspace. */
  onHide?: () => void;
};

const AGENT_ROSTER = [
  { name: "Project Reader", role: "Reads the Brief, needs, and skills" },
  { name: "Tech Advisor", role: "Options, risk check, and Technology Plan" },
  { name: "Reviewer", role: "Checks Technology Plan and Interview questions" },
  { name: "Bench Matcher", role: "Checks your internal Bench first" },
  { name: "Candidate Finder", role: "Blind skills-only external ranking" },
  { name: "Interviewer", role: "10 targeted questions + Sample Answers" },
] as const;

export function currentWorkingAgent(events: SidePanelEvent[], running: boolean): string | null {
  if (!running) return null;
  // The Project Reader starts every Run, before the first event arrives.
  if (events.length === 0) return "Project Reader";
  const last = events.at(-1);
  if (last?.type === "handoff" || last?.type === "send_back") return last.to;
  if (last?.type === "tool") return last.agent;
  // A step or checklist ends an agent's work: nobody is working until the next handoff.
  return null;
}

type ActivityStepStatus = "working" | "done" | "attention" | "failed";

type ActivityStep = {
  id: string;
  stepNumber: number;
  agent: HandoffTarget;
  status: ActivityStepStatus;
  summary: string;
  meta?: string;
  events: SidePanelEvent[];
};

/**
 * Group flat SSE side-panel events into discrete collapsible agent steps.
 * Each `handoff` or `send_back` begins a step; as soon as the agent emits its
 * completion `step`/`checklist` (or the next step starts), the step becomes `done`
 * and automatically collapses into a compact expandable receipt.
 */
function groupActivitySteps(
  events: SidePanelEvent[],
  running: boolean,
  finished: boolean,
  failed: boolean,
): ActivityStep[] {
  const rawGroups: { id: string; agent: HandoffTarget; events: SidePanelEvent[] }[] = [];

  events.forEach((event, index) => {
    if (event.type === "handoff" || event.type === "send_back") {
      rawGroups.push({
        id: `step-${rawGroups.length}-${event.to}-${index}`,
        agent: event.to,
        events: [event],
      });
      return;
    }

    const current = rawGroups.at(-1);
    const eventAgent: HandoffTarget = event.agent;
    if (current && current.agent === eventAgent) {
      current.events.push(event);
    } else {
      rawGroups.push({
        id: `step-${rawGroups.length}-${eventAgent}-${index}`,
        agent: eventAgent,
        events: [event],
      });
    }
  });

  // While running before the very first handoff arrives, show Project Reader starting up.
  if (rawGroups.length === 0 && running) {
    return [
      {
        id: "step-boot-project-reader",
        stepNumber: 1,
        agent: "Project Reader",
        status: "working",
        summary: "Reading the Brief…",
        events: [],
      },
    ];
  }

  return rawGroups.map((group, index) => {
    const isLast = index === rawGroups.length - 1;
    const stepEvent = [...group.events].reverse().find((e) => e.type === "step");
    const checklistEvent = [...group.events].reverse().find((e) => e.type === "checklist");
    const handoffEvent = group.events.find((e) => e.type === "handoff");
    const sendBackEvent = group.events.find((e) => e.type === "send_back");
    const toolCalls = group.events.filter((e) => e.type === "tool" && e.step.phase === "call");

    const hasCompletion =
      stepEvent !== undefined ||
      checklistEvent !== undefined ||
      (group.agent === "Kickoff Summary" && finished);

    const isWorking = isLast && running && !hasCompletion;
    // The agent whose LLM call failed never sent its completion event.
    const isFailed = isLast && failed && !hasCompletion;

    const failedChecklistCount = checklistEvent
      ? checklistEvent.items.filter((item) => !item.passed).length
      : 0;

    const status: ActivityStepStatus = isWorking
      ? "working"
      : isFailed
        ? "failed"
        : failedChecklistCount > 0 || sendBackEvent !== undefined
        ? "attention"
        : "done";

    let summary = "";
    if (stepEvent) {
      summary = stepEvent.message;
    } else if (checklistEvent) {
      const passed = checklistEvent.items.filter((item) => item.passed).length;
      const total = checklistEvent.items.length;
      summary = `${checklistEvent.title} (${passed}/${total} passed)`;
    } else if (sendBackEvent) {
      summary = `Sent ${sendBackEvent.work} back to fix`;
    } else if (isFailed) {
      summary = "Stopped: this step didn't finish";
    } else if (handoffEvent) {
      summary = isWorking ? `${handoffEvent.reason}…` : handoffEvent.reason;
    }

    let meta: string | undefined;
    if (checklistEvent) {
      const passed = checklistEvent.items.filter((item) => item.passed).length;
      meta = `${passed}/${checklistEvent.items.length} ✓`;
    } else if (toolCalls.length > 0) {
      meta = `${toolCalls.length} ${toolCalls.length === 1 ? "search" : "searches"}`;
    } else if (sendBackEvent) {
      meta = "Revision";
    }

    return {
      id: group.id,
      stepNumber: index + 1,
      agent: group.agent,
      status,
      summary,
      meta,
      events: group.events,
    };
  });
}

/** Compact mobile-only live bar pinned above stages so progress isn't buried below the fold. */
export function MobileActivityBar({ events, running, waitingFor, finished, onHide }: Props) {
  const workingAgent = currentWorkingAgent(events, running);
  if (!running && !waitingFor && !finished && events.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-3 rounded-xl bg-rail/85 px-4 py-2.5 text-xs ring-1 ring-ink/[0.05] lg:hidden print:hidden"
    >
      <div className="flex min-w-0 items-center gap-2">
        {workingAgent ? (
          <>
            <Loader2
              className="size-3.5 shrink-0 animate-spin text-petrol motion-reduce:animate-none"
              aria-hidden
            />
            <span className="truncate font-medium text-ink">
              {workingAgent === "Kickoff Summary"
                ? "Writing the Kickoff Summary…"
                : `${workingAgent} is working…`}
            </span>
          </>
        ) : waitingFor ? (
          <>
            <Hand className="size-3.5 shrink-0 text-gate" aria-hidden />
            <span className="truncate font-medium text-gate">{waitingFor}</span>
          </>
        ) : finished ? (
          <>
            <Flag className="size-3.5 shrink-0 text-emerald" aria-hidden />
            <span className="truncate font-medium text-emerald">Kickoff Summary ready</span>
          </>
        ) : (
          <span className="truncate text-ink-secondary">
            {events.length} agent {events.length === 1 ? "event" : "events"} logged
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={() => scrollToElement(document.getElementById("agent-activity-panel"))}
          className="font-medium text-petrol underline decoration-petrol/40 hover:text-petrol-hover"
        >
          View log
        </button>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="font-medium text-ink-muted hover:text-ink"
          >
            Hide
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Sticky desktop Agent Activity panel:
 * Groups live events into collapsible steps per agent handoff. Each step stays open while
 * active and automatically collapses into a crisp expandable row as soon as it completes.
 */
export function SidePanel({
  events,
  running,
  waitingFor,
  finished,
  failed = false,
  onHide,
}: Props) {
  const workingAgent = currentWorkingAgent(events, running);
  const steps = useMemo(
    () => groupActivitySteps(events, running, finished, failed),
    [events, running, finished, failed],
  );
  const [manualOverrides, setManualOverrides] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedToBottomRef = useRef(true);

  // Clear manual overrides when a New Run resets the event stream.
  useEffect(() => {
    if (events.length === 0) setManualOverrides({});
  }, [events.length]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  }

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pinnedToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [events.length, steps.length, workingAgent, waitingFor, finished]);

  function isStepExpanded(step: ActivityStep): boolean {
    if (step.id in manualOverrides) return manualOverrides[step.id];
    // Open automatically while actively working; auto-close as soon as the step finishes.
    return step.status === "working";
  }

  function toggleStep(step: ActivityStep) {
    const currentlyOpen = isStepExpanded(step);
    setManualOverrides((prev) => ({ ...prev, [step.id]: !currentlyOpen }));
  }

  const anyExpanded = steps.some((step) => isStepExpanded(step));

  function toggleAllSteps() {
    const nextOpen = !anyExpanded;
    const next: Record<string, boolean> = {};
    for (const step of steps) next[step.id] = nextOpen;
    setManualOverrides(next);
  }

  const completedCount = steps.filter(
    (s) => s.status !== "working" && s.status !== "failed",
  ).length;

  const statusBadge = running ? (
    <Badge tone="petrol">Live</Badge>
  ) : waitingFor ? (
    <Badge tone="gate">Human Gate</Badge>
  ) : finished ? (
    <Badge tone="emerald">Complete</Badge>
  ) : failed ? (
    <Badge tone="crimson">Stopped</Badge>
  ) : (
    <Badge tone="neutral">6 agents</Badge>
  );

  return (
    <aside
      id="agent-activity-panel"
      aria-labelledby="agent-activity-heading"
      aria-busy={running}
      className="flex flex-col overflow-hidden rounded-2xl bg-rail/80 ring-1 ring-ink/[0.06] lg:sticky lg:top-[8.75rem] lg:max-h-[calc(100vh-10.25rem)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="agent-activity-heading" className="truncate text-sm font-semibold text-ink">
            Agent activity
          </h2>
          {statusBadge}
        </div>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            aria-label="Hide agent activity"
            title="Hide agent activity"
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-paper/80 hover:text-ink"
          >
            <EyeOff className="size-3.5" aria-hidden />
            <span>Hide</span>
          </button>
        )}
      </div>

      {/* Body */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="rail-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5"
      >
        {steps.length === 0 ? (
          <div className="space-y-3 px-1">
            <p className="text-xs leading-relaxed text-ink-secondary">
              As the Run progresses, each specialist agent opens here while working and closes
              automatically once its step is done.
            </p>
            <ol className="space-y-2">
              {AGENT_ROSTER.map((agent, index) => (
                <li
                  key={agent.name}
                  className="flex items-start gap-2.5 rounded-xl bg-paper/75 px-3 py-2.5 text-xs"
                >
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-canvas font-mono text-[11px] font-semibold tabular-nums text-ink-muted">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-ink">{agent.name}</div>
                    <div className="mt-0.5 text-ink-muted">{agent.role}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-ink-muted">
              <span>
                {completedCount} of {steps.length} {steps.length === 1 ? "step" : "steps"} complete
              </span>
              {steps.length > 1 ? (
                <button
                  type="button"
                  onClick={toggleAllSteps}
                  className="font-medium text-petrol transition-colors hover:text-petrol-hover"
                >
                  {anyExpanded ? "Collapse all" : "Expand all"}
                </button>
              ) : (
                <span>Click to inspect</span>
              )}
            </div>

            <ol
              aria-live="polite"
              aria-relevant="additions"
              className="space-y-2"
            >
              {steps.map((step) => {
                const open = isStepExpanded(step);
                const isWorking = step.status === "working";
                const isAttention = step.status === "attention";
                const isFailed = step.status === "failed";

                return (
                  <li
                    key={step.id}
                    className={`overflow-hidden rounded-xl transition-colors duration-150 ${
                      isWorking
                        ? "bg-paper ring-1 ring-petrol-border"
                        : isFailed
                          ? "bg-paper ring-1 ring-crimson-border"
                          : open
                          ? "bg-paper shadow-[0_1px_2px_rgba(15,26,43,0.05)]"
                          : "bg-paper/75 hover:bg-paper"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => toggleStep(step)}
                      className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left"
                    >
                      <span className="mt-0.5 shrink-0">
                        {isWorking ? (
                          <Loader2
                            className="size-4 animate-spin text-petrol motion-reduce:animate-none"
                            aria-hidden
                          />
                        ) : isFailed ? (
                          <CircleX className="size-4 text-crimson" aria-hidden />
                        ) : isAttention ? (
                          <CircleAlert className="size-4 text-gate" aria-hidden />
                        ) : (
                          <CircleCheck className="size-4 text-emerald" aria-hidden />
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-ink">
                            <span className="mr-1.5 font-mono text-[11px] font-medium tabular-nums text-ink-muted">
                              {step.stepNumber}.
                            </span>
                            {step.agent}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {step.meta && (
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                                  isAttention
                                    ? "bg-gate-subtle text-gate"
                                    : "bg-canvas text-ink-muted"
                                }`}
                              >
                                {step.meta}
                              </span>
                            )}
                            <ChevronDown
                              className={`size-3.5 text-ink-muted transition-transform duration-150 ${
                                open ? "rotate-180" : ""
                              }`}
                              aria-hidden
                            />
                          </span>
                        </span>

                        {!open && step.summary && (
                          <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                            {step.summary}
                          </span>
                        )}
                      </span>
                    </button>

                    {open && (
                      <div className="border-t border-hairline-subtle px-3 py-2.5">
                        {step.events.length === 0 ? (
                          <p className="text-xs text-ink-secondary">{step.summary}</p>
                        ) : (
                          <ul className="space-y-2.5">
                            {step.events.map((event, eventIndex) => (
                              <li key={`${event.type}-${eventIndex}`}>
                                <SidePanelEntry event={event} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {/* Pinned Status Footer */}
      {(workingAgent || finished || (waitingFor && !running)) && (
        <div
          role="status"
          aria-live="polite"
          className={`border-t px-4 py-3 text-xs leading-relaxed ${
            waitingFor && !running
              ? "border-gate-border/50 bg-gate-subtle text-gate"
              : finished
                ? "border-emerald-border bg-emerald-subtle text-emerald"
                : "border-petrol-border bg-petrol-subtle text-petrol"
          }`}
        >
          {workingAgent && (
            <div className="flex items-center gap-2 font-medium">
              <Loader2
                className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
                aria-hidden
              />
              <span>
                {workingAgent === "Kickoff Summary"
                  ? "Writing the Kickoff Summary…"
                  : `${workingAgent} is working…`}
              </span>
            </div>
          )}
          {!workingAgent && waitingFor && !running && (
            <div className="flex items-start gap-2 font-medium">
              <Hand className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{waitingFor}</span>
            </div>
          )}
          {!workingAgent && finished && (
            <div className="flex items-start gap-2 font-medium">
              <Flag className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>Run finished: the Kickoff Summary is ready</span>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

function SidePanelEntry({ event }: { event: SidePanelEvent }) {
  switch (event.type) {
    case "handoff":
      return (
        <div className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
          <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-petrol" aria-hidden />
          <span className="min-w-0">
            <span className="font-semibold text-ink">{event.to}</span>, {event.reason}
          </span>
        </div>
      );
    case "send_back":
      return (
        <div className="flex items-start gap-2 rounded-lg bg-gate-subtle p-2.5 text-xs leading-relaxed text-gate">
          <Undo2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <div className="min-w-0">
            <span className="font-semibold">Reviewer</span> sent {event.work} back to the{" "}
            <span className="font-semibold">{event.to}</span> to fix:
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              {event.failed_items.map((item, index) => (
                <li key={index}>{concernText(item)}</li>
              ))}
            </ul>
          </div>
        </div>
      );
    case "step":
      return (
        <div className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
          <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden />
          <span className="min-w-0">{event.message}</span>
        </div>
      );
    case "tool":
      return event.step.phase === "call" ? (
        <div className="flex items-start gap-2 pl-1">
          <Wrench className="mt-1 size-3 shrink-0 text-ink-muted" aria-hidden />
          <code className="min-w-0 break-words rounded-md bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
            {event.step.tool}({event.step.detail})
          </code>
        </div>
      ) : (
        <div className="flex items-start gap-2 pl-1 text-xs leading-relaxed text-ink-muted">
          <CornerDownRight className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">{event.step.detail}</span>
        </div>
      );
    case "checklist":
      return (
        <div className="space-y-2 rounded-lg bg-canvas p-3 text-xs">
          <div className="font-semibold text-ink">{event.title}</div>
          <ul className="space-y-1.5">
            {event.items.map((item, index) => (
              <li key={index} className="flex items-start gap-2 leading-relaxed">
                {item.passed ? (
                  <CircleCheck
                    role="img"
                    aria-label="Passed"
                    className="mt-0.5 size-3.5 shrink-0 text-emerald"
                  />
                ) : (
                  <CircleX
                    role="img"
                    aria-label="Failed"
                    className="mt-0.5 size-3.5 shrink-0 text-crimson"
                  />
                )}
                <span className="min-w-0">
                  <span className="font-medium text-ink">{item.label}</span>
                  <span className="block text-ink-muted">{item.note}</span>
                </span>
              </li>
            ))}
          </ul>
          {event.concerns_carried && (
            <p className="rounded-md bg-gate-subtle px-2.5 py-1.5 font-medium text-gate">
              Already sent back once, so the Run continues; these concerns go into the Kickoff
              Summary's risk notes.
            </p>
          )}
        </div>
      );
  }
}
