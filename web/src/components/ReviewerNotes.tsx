import { CircleAlert, Undo2 } from "lucide-react";
import type { ChecklistItem, Review } from "../api/types";

type Props = {
  /** What was checked, e.g. "the Technology Plan" (glossary terms). */
  work: string;
  review: Review | null;
  /** The failed check that sent the work back once, if it was. */
  sendBack: Review | null;
};

/** One failed checklist item as text, for the side panel and the notes below checked work. */
export function concernText(item: ChecklistItem): string {
  return `✗ ${item.label}: ${item.note}`;
}

function concerns(review: Review): string[] {
  return review.items.filter((item) => !item.passed).map(concernText);
}

/** Under checked work: whether the Reviewer sent it back once, and any concerns still open. */
export function ReviewerNotes({ work, review, sendBack }: Props) {
  const open = review ? concerns(review) : [];
  if (!sendBack && open.length === 0) return null;

  return (
    <div className="space-y-2 text-sm">
      {sendBack && (
        <div className="flex items-start gap-2 rounded-md bg-slate-50 p-3 text-slate-700">
          <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <span className="font-medium">Fixed once:</span> the Reviewer sent {work} back
            because: {concerns(sendBack).join(" ")}
          </div>
        </div>
      )}
      {open.length > 0 && (
        <div className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-amber-900">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <span className="font-medium">
              {sendBack
                ? "Still open after the fix, so carried into the Kickoff Summary: "
                : "The Reviewer flagged: "}
            </span>
            {open.join(" ")}
          </div>
        </div>
      )}
    </div>
  );
}
