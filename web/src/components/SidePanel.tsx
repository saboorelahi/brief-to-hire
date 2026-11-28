import {
  ArrowRight,
  CircleCheck,
  CircleX,
  CornerDownRight,
  Flag,
  Hand,
  Loader2,
  Undo2,
  Wrench,
} from "lucide-react";
import type { SidePanelEvent } from "../api/types";
import { concernText } from "./ReviewerNotes";

type Props = {
  events: SidePanelEvent[];
  running: boolean;
  /** Set when the Run is stopped at a Human Gate, saying what the user should do. */
  waitingFor: string | null;
  /** Set when the Run has ended with its Kickoff Summary. */
  finished: boolean;
};

/** Streams each agent's work live: handoffs with their reasons, steps and checklists. */
export function SidePanel({ events, running, waitingFor, finished }: Props) {
  const last = events.at(-1);
  // An agent is working from its handoff (or send-back) until its result step; tool steps
  // happen meanwhile.
  const lastAgent =
    last?.type === "handoff" || last?.type === "send_back"
      ? last.to
      : last?.type === "tool"
        ? last.agent
        : null;
  const workingAgent = running ? lastAgent : null;

  return (
    <aside className="h-fit rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Agent activity
      </h2>

      {events.length === 0 && !running && (
        <p className="mt-3 text-sm text-slate-500">Agents' steps appear here as they work.</p>
      )}

      <ol className="mt-3 space-y-2 text-sm">
        {events.map((event, index) => (
          <li key={index}>
            <SidePanelEntry event={event} />
          </li>
        ))}
        {workingAgent && (
          <li className="flex items-center gap-2 text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {workingAgent === "Kickoff Summary"
              ? "Writing the Kickoff Summary…"
              : `${workingAgent} is working…`}
          </li>
        )}
        {finished && (
          <li className="flex items-start gap-2 font-medium text-green-800">
            <Flag className="mt-0.5 size-4 shrink-0" aria-hidden />
            Run finished: the Kickoff Summary is ready
          </li>
        )}
        {waitingFor && !running && (
          <li className="flex items-start gap-2 font-medium text-amber-800">
            <Hand className="mt-0.5 size-4 shrink-0" aria-hidden />
            {waitingFor}
          </li>
        )}
      </ol>
    </aside>
  );
}

function SidePanelEntry({ event }: { event: SidePanelEvent }) {
  switch (event.type) {
    case "handoff":
      return (
        <div className="flex items-start gap-2 text-slate-600">
          <ArrowRight className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-medium text-slate-900">{event.to}</span>, {event.reason}
          </span>
        </div>
      );
    case "send_back":
      return (
        <div className="flex items-start gap-2 rounded-md bg-amber-50 p-2 text-amber-900">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <span className="font-medium">Reviewer</span> sent {event.work} back to the{" "}
            <span className="font-medium">{event.to}</span> to fix:
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
              {event.failed_items.map((item, index) => (
                <li key={index}>{concernText(item)}</li>
              ))}
            </ul>
          </div>
        </div>
      );
    case "step":
      return (
        <div className="flex items-start gap-2">
          <CircleCheck className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden />
          <span>
            <span className="font-medium">{event.agent}:</span> {event.message}
          </span>
        </div>
      );
    case "tool":
      return event.step.phase === "call" ? (
        <div className="flex items-start gap-2 pl-6 text-slate-600">
          <Wrench className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="font-mono text-xs">
            {event.step.tool}({event.step.detail})
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2 pl-6 text-slate-600">
          <CornerDownRight className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="text-xs">{event.step.detail}</span>
        </div>
      );
    case "checklist":
      return (
        <div className="space-y-1">
          <div className="font-medium">
            {event.agent}: {event.title}
          </div>
          <ul className="space-y-1">
            {event.items.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                {item.passed ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-green-600" aria-label="Passed" />
                ) : (
                  <CircleX className="mt-0.5 size-4 shrink-0 text-red-600" aria-label="Failed" />
                )}
                <span>
                  {item.label}
                  <span className="block text-xs text-slate-500">{item.note}</span>
                </span>
              </li>
            ))}
          </ul>
          {event.concerns_carried && (
            <p className="text-xs font-medium text-amber-800">
              Already sent back once, so the Run continues; these concerns go into the Kickoff
              Summary's risk notes.
            </p>
          )}
        </div>
      );
  }
}
