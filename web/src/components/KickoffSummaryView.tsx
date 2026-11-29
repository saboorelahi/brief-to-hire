import { Check, Copy, FileDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import type { KickoffSummary } from "../api/types";
import { Badge, scrollToElement } from "./ui";

type Props = {
  summary: KickoffSummary;
};

// UTC date formatter matching BenchMatchView so ISO dates never shift across timezones.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// Styles for the Markdown, on screen and in print. Print sizes stay compact so the summary
// fits strictly on one page under @page { margin: 12mm }.
const markdownComponents: Components = {
  // The dark on-screen header band already titles the Kickoff Summary; keep <h1> in print/PDF.
  h1: ({ children }) => (
    <h2 className="hidden print:block print:text-lg print:font-semibold print:tracking-[-0.02em] print:text-black">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="mt-5 border-b border-hairline pb-1.5 text-sm font-semibold text-ink first:mt-0 print:mt-2 print:border-slate-300 print:pb-0.5 print:text-black">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="mt-2 max-w-[68ch] leading-relaxed text-ink-secondary print:mt-1 print:max-w-none print:leading-snug print:text-black">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed text-ink-secondary print:mt-1 print:space-y-0.5 print:leading-snug print:text-black">
      {children}
    </ul>
  ),
  strong: ({ children }) => <strong className="font-semibold text-ink print:text-black">{children}</strong>,
};

type CopyState = "idle" | "copied" | "failed";

/** The one-page result of the Run, with Copy Markdown and Print / Save PDF (browser print). */
export function KickoffSummaryView({ summary }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  useEffect(() => {
    scrollToElement(sectionRef.current, "start");
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(summary.markdown);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState("idle"), 2500);
  }

  /** Opens the browser's print dialog on a print-styled page, where it can be saved as PDF. */
  function downloadPdf() {
    const title = document.title;
    // The browser suggests the page title as the PDF's file name.
    document.title = "Kickoff Summary";
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  }

  const formattedStart = summary.start_date
    ? dateFormat.format(new Date(summary.start_date))
    : "Not set";

  return (
    <section
      ref={sectionRef}
      id="kickoff-summary"
      className="scroll-mt-32 overflow-hidden rounded-xl border border-obsidian/25 bg-paper print:overflow-visible print:rounded-none print:border-0 print:p-0 print:text-[10pt] print:leading-snug"
    >
      {/* Executive on-screen header band (hidden in print so the PDF stays strictly 1 page) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-obsidian px-5 py-4 text-paper sm:px-6 print:hidden">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base font-semibold tracking-[-0.015em] text-paper">
            Kickoff Summary
          </h2>
          {summary.focus_role_open ? (
            <Badge tone="gate">Focus Role open</Badge>
          ) : (
            <Badge tone="emerald">Role staffed</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="text-xs text-paper/85">
            {copyState === "copied" && "Copied as Markdown"}
            {copyState === "failed" && "Couldn't copy; select the text instead"}
          </span>
          <button
            type="button"
            onClick={copyMarkdown}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-paper/30 bg-paper/10 px-3 py-1.5 text-xs font-medium text-paper transition-colors hover:bg-paper/20"
          >
            {copyState === "copied" ? (
              <Check className="size-3.5" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-paper px-3 py-1.5 text-xs font-semibold text-obsidian transition-colors hover:bg-canvas"
          >
            <FileDown className="size-3.5" aria-hidden />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* On-screen executive metadata strip (hidden in print; Markdown carries full facts) */}
      <dl className="grid grid-cols-2 divide-y divide-hairline border-b border-hairline bg-canvas text-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0 print:hidden">
        <div className="p-3.5 sm:px-4">
          <dt className="font-medium text-ink-muted">Focus Role</dt>
          <dd className="mt-1 font-semibold text-ink">{summary.focus_role}</dd>
        </div>
        <div className="p-3.5 sm:px-4">
          <dt className="font-medium text-ink-muted">Staffing</dt>
          <dd className="mt-1 font-semibold text-ink">
            {summary.focus_role_open ? "Open (not filled)" : summary.filled_by}
          </dd>
          {summary.filled_how && (
            <dd className="mt-0.5 text-ink-muted">{summary.filled_how}</dd>
          )}
        </div>
        <div className="p-3.5 sm:px-4">
          <dt className="font-medium text-ink-muted">Target Start</dt>
          <dd className="mt-1 font-mono font-semibold tabular-nums text-ink">{formattedStart}</dd>
        </div>
        <div className="p-3.5 sm:px-4">
          <dt className="font-medium text-ink-muted">Technology &amp; Size</dt>
          <dd className="mt-1 font-semibold text-ink">{summary.technology}</dd>
          <dd className="mt-0.5 tabular-nums text-ink-muted">
            {summary.duration}, {summary.team_size}{" "}
            {summary.team_size === 1 ? "person" : "people"}
          </dd>
        </div>
      </dl>

      {/* Main Markdown body — renders both on screen and as the exact 1-page print document */}
      <div className="p-5 text-sm text-ink-secondary sm:p-6 print:p-0 print:text-[length:inherit] print:text-black">
        <Markdown components={markdownComponents}>{summary.markdown}</Markdown>
      </div>

      <p className="hidden pt-2 text-xs text-slate-500 print:block">
        Made with Brief-to-Hire. All people are made-up sample data.
      </p>
    </section>
  );
}
