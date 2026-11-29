import { CircleAlert, Undo2 } from "lucide-react";
import type { ChecklistItem, Review } from "../api/types";

type Props = {
  /** What was checked, e.g. "the Technology Plan" (glossary terms). */
  work: string;
  review: Review | null;
  /** The failed check that sent the work back once, if it was. */
  sendBack: Review | null;
  /** The work is checked only once (questions changed as the user asked): concerns are carried. */
  carried?: boolean;
};

/** One failed checklist item as text, for the side panel and the notes below checked work. */
export function concernText(item: ChecklistItem): string {
  return `✗ ${item.label}: ${item.note}`;
}

function concerns(review: Review): string[] {
  return review.items.filter((item) => !item.passed).map(concernText);
}

/** Under checked work: whether the Reviewer sent it back once, and any concerns still open. */
export function ReviewerNotes({ work, review, sendBack, carried = false }: Props) {
  const open = review ? concerns(review) : [];
  if (!sendBack && open.length === 0) return null;

  return (
    <div className="space-y-2.5 text-sm">
      {sendBack && (
        <div className="flex items-start gap-2.5 rounded-lg border border-hairline bg-rail/75 p-3.5 text-ink-secondary">
          <Undo2 className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
          <div className="min-w-0 leading-relaxed">
            <span className="font-semibold text-ink">Fixed once:</span> the Reviewer sent {work}{" "}
            back because: {concerns(sendBack).join(" ")}
          </div>
        </div>
      )}
      {open.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-gate-border bg-gate-subtle p-3.5 text-gate">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="min-w-0 leading-relaxed">
            <span className="font-semibold">
              {sendBack
                ? "Still open after the fix, so carried into the Kickoff Summary: "
                : carried
                  ? `The Reviewer flagged ${work}, carried into the Kickoff Summary: `
                  : "The Reviewer flagged: "}
            </span>
            {open.join(" ")}
          </div>
        </div>
      )}
    </div>
  );
}
