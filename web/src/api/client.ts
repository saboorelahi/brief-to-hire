// The one module that talks to the API. Every frontend request goes through here.

import { fetchEventSource } from "@microsoft/fetch-event-source";
import type { Run, RunRequest, SampleBrief, StreamEvent } from "./types";

const API_BASE: string = import.meta.env.VITE_API_BASE || "/api";

/** Thrown for any failure that should end a request with a message rather than retry. */
export class ApiError extends Error {
  /** False when sending the same Run again would fail the same way. */
  readonly canRetry: boolean;

  constructor(message: string, { canRetry = true }: { canRetry?: boolean } = {}) {
    super(message);
    this.canRetry = canRetry;
  }
}

export async function getSampleBriefs(): Promise<SampleBrief[]> {
  const response = await fetch(`${API_BASE}/sample-briefs`);
  if (!response.ok) throw new ApiError(`Couldn't load the sample Briefs (HTTP ${response.status}).`);
  return (await response.json()) as SampleBrief[];
}

/**
 * Send the Run state and call `onEvent` for each event as the server streams it, until the
 * Run reaches its next Human Gate. Resolves when the stream closes or `signal` aborts;
 * rejects with ApiError.
 */
export async function streamRunStage(
  run: Run,
  onEvent: (event: StreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const body: RunRequest = { run };
  await fetchEventSource(`${API_BASE}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
    // Keep the stream open when the tab is hidden; reopening would re-run the stage.
    openWhenHidden: true,
    async onopen(response) {
      const contentType = response.headers.get("content-type") ?? "";
      if (response.status === 422) {
        // Retrying sends the same Run again, so it would fail the same way.
        throw new ApiError("The server couldn't read this Run's data. Please start a New Run.", {
          canRetry: false,
        });
      }
      if (!response.ok || !contentType.startsWith("text/event-stream")) {
        throw new ApiError(`The server couldn't start this step (HTTP ${response.status}).`);
      }
    },
    onmessage(message) {
      onEvent(JSON.parse(message.data) as StreamEvent);
    },
    onerror(error: unknown) {
      // Throwing stops fetch-event-source from retrying, which would re-POST the request.
      if (error instanceof ApiError) throw error;
      throw new ApiError("Lost the connection to the server.");
    },
  });
}
