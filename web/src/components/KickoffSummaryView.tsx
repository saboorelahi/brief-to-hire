import { Check, Copy, FileDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import type { KickoffSummary } from "../api/types";

type Props = {
  summary: KickoffSummary;
};

// Styles for the Markdown, on screen and in print. Print sizes are smaller so the summary
// fits one page.
const markdownComponents: Components = {
  h1: ({ children }) => <h2 className="text-xl font-semibold print:text-lg">{children}</h2>,
  h2: ({ children }) => (
    <h3 className="mt-4 border-b border-slate-200 pb-1 font-semibold print:mt-2">{children}</h3>
  ),
  p: ({ children }) => <p className="mt-2 print:mt-1">{children}</p>,
  ul: ({ children }) => <ul className="mt-2 list-disc space-y-1 pl-5 print:mt-1 print:space-y-0.5">{children}</ul>,
};

type CopyState = "idle" | "copied" | "failed";

/** The one-page result of the Run, with Copy (as Markdown) and Download PDF (browser print). */
export function KickoffSummaryView({ summary }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(summary.markdown);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    window.setTimeout(() => setCopyState("idle"), 2500);
  }

  /** Opens the browser's print dialog on a print-styled page, where it can be saved as PDF. */
  function downloadPdf() {
    const title = document.title;
    // The browser suggests the page title as the PDF's file name.
    document.title = "Kickoff Summary";
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  }

  return (
    <section
      ref={sectionRef}
      id="kickoff-summary"
      className="scroll-mt-4 space-y-3 rounded-lg border border-slate-900 p-5 print:rounded-none print:border-0 print:p-0 print:text-[10pt] print:leading-snug"
    >
      <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
        <span role="status" className="text-sm text-slate-600">
          {copyState === "copied" && "Copied as Markdown"}
          {copyState === "failed" && "Couldn't copy; select the text and copy it instead"}
        </span>
        <button
          type="button"
          onClick={copyMarkdown}
          className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
        >
          {copyState === "copied" ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          Copy
        </button>
        <button
          type="button"
          onClick={downloadPdf}
          className="flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
        >
          <FileDown className="size-4" aria-hidden />
          Download PDF
        </button>
      </div>

      <div className="text-sm text-slate-800 print:text-[length:inherit] print:text-black">
        <Markdown components={markdownComponents}>{summary.markdown}</Markdown>
      </div>
      <p className="hidden pt-2 text-xs text-slate-500 print:block">
        Made with Brief-to-Hire. All people are made-up sample data.
      </p>
    </section>
  );
}
