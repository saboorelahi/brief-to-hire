// The one module that talks to the API. Every frontend request goes through here.

import { fetchEventSource } from "@microsoft/fetch-event-source";
import type { DemoEvent } from "./types";

const API_BASE: string = import.meta.env.VITE_API_BASE || "/api";

/** Thrown for any failure that should end the stream with a message rather than retry. */
export class ApiError extends Error {}

/**
 * Start the fake demo Run and call `onEvent` for each event as it arrives.
 * Resolves when the server closes the stream or `signal` aborts; rejects with ApiError.
 */
export async function streamDemoRun(
  onEvent: (event: DemoEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  await fetchEventSource(`${API_BASE}/demo-run`, {
    method: "POST",
    signal,
    // Keep the stream open when the tab is hidden; reopening would restart the Run.
    openWhenHidden: true,
    async onopen(response) {
      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || !contentType.startsWith("text/event-stream")) {
        throw new ApiError(`The server could not start the stream (HTTP ${response.status}).`);
      }
    },
    onmessage(message) {
      onEvent(JSON.parse(message.data) as DemoEvent);
    },
    onerror(error: unknown) {
      // Throwing stops fetch-event-source from retrying, which would re-POST the request.
      if (error instanceof ApiError) throw error;
      throw new ApiError("Lost the connection to the server.");
    },
  });
}
