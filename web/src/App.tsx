// Deploy test page (ticket 01): shows fake agent events as they arrive, with the time each
// one arrived, so it is easy to see whether they stream one at a time or all at once.

import { useEffect, useRef, useState } from "react";
import { ApiError, streamDemoRun } from "./api/client";
import type { DemoEvent } from "./api/types";

type ReceivedEvent = { event: DemoEvent; arrivedAfterMs: number };
type StreamStatus = "idle" | "running" | "done" | "error";

export default function App() {
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [events, setEvents] = useState<ReceivedEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function start() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const startedAt = performance.now();
    setEvents([]);
    setError(null);
    setStatus("running");
    try {
      await streamDemoRun((event) => {
        const arrivedAfterMs = performance.now() - startedAt;
        setEvents((previous) => [...previous, { event, arrivedAfterMs }]);
      }, controller.signal);
      if (!controller.signal.aborted) setStatus("done");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Something went wrong.");
      setStatus("error");
    }
  }

  return (
    <main className="mx-auto max-w-xl p-8 font-sans text-slate-900">
      <h1 className="text-2xl font-semibold">Brief-to-Hire: streaming test</h1>
      <p className="mt-1 text-sm text-slate-600">
        Fake agent events should appear one at a time, about 2 seconds apart.
      </p>

      <button
        type="button"
        onClick={start}
        disabled={status === "running"}
        className="mt-6 rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
      >
        {status === "running" ? "Streaming…" : "Start demo run"}
      </button>

      <ol className="mt-6 space-y-2">
        {events.map(({ event, arrivedAfterMs }) => (
          <li key={event.step} className="rounded border border-slate-200 p-3">
            <div className="flex justify-between text-xs text-slate-500">
              <span>
                {event.step}/{event.total} · {event.agent}
              </span>
              <span>+{(arrivedAfterMs / 1000).toFixed(1)}s</span>
            </div>
            <div className="mt-1">{event.message}</div>
          </li>
        ))}
      </ol>

      {status === "done" && <p className="mt-4 text-sm text-green-700">Stream finished.</p>}
      {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    </main>
  );
}
