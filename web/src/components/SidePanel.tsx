import { ArrowRight, CircleCheck, Loader2 } from "lucide-react";
import type { SidePanelEvent } from "../api/types";

type Props = {
  events: SidePanelEvent[];
  running: boolean;
};

/** Streams each agent's work live: handoffs with their reasons, and each agent's steps. */
export function SidePanel({ events, running }: Props) {
  const last = events.at(-1);
  const workingAgent = running && last?.type === "handoff" ? last.to : null;

  return (
    <aside className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Agent activity
      </h2>

      {events.length === 0 && !running && (
        <p className="mt-3 text-sm text-slate-500">Agents' steps appear here as they work.</p>
      )}

      <ol className="mt-3 space-y-2 text-sm">
        {events.map((event, index) =>
          event.type === "handoff" ? (
            <li key={index} className="flex items-start gap-2 text-slate-600">
              <ArrowRight className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="font-medium text-slate-900">{event.to}</span>, {event.reason}
              </span>
            </li>
          ) : (
            <li key={index} className="flex items-start gap-2">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden />
              <span>
                <span className="font-medium">{event.agent}:</span> {event.message}
              </span>
            </li>
          ),
        )}
        {workingAgent && (
          <li className="flex items-center gap-2 text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {workingAgent} is working…
          </li>
        )}
      </ol>
    </aside>
  );
}
