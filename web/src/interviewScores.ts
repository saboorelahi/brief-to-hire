// Interview scores: the average and the advisory Fit label, shared by the views.
import { FIT_THRESHOLD } from "./api/types";
import type { InterviewScore } from "./api/types";

/** The average of the answers scored so far, or null if none are. */
export function averageScore(scores: (InterviewScore | null)[]): number | null {
  const scored = scores.filter((score): score is InterviewScore => score !== null);
  if (scored.length === 0) return null;
  return scored.reduce<number>((sum, score) => sum + score, 0) / scored.length;
}

/** The advisory label for an Interview average (mirrors fit_label in api/agents/interviewer.py). */
export function fitLabel(average: number): "Fit" | "Not a fit" {
  return average >= FIT_THRESHOLD ? "Fit" : "Not a fit";
}
