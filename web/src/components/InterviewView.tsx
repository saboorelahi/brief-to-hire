import { CircleAlert, MessageSquareText } from "lucide-react";
import { FIT_THRESHOLD } from "../api/types";
import type {
  InterviewQuestions,
  InterviewQuestionsReview,
  InterviewScore,
  RankedCandidate,
} from "../api/types";

type Props = {
  chosen: RankedCandidate;
  questions: InterviewQuestions;
  review: InterviewQuestionsReview | null;
  scores: (InterviewScore | null)[] | null;
  canScore: boolean;
  onScore: (questionIndex: number, score: InterviewScore) => void;
  /** Set once the user chose Hire; the Interview is then read-only. */
  hired: boolean;
  onHire: () => void;
};

const SCORE_CHOICES: InterviewScore[] = [1, 2, 3, 4, 5];

/** The average of the answers scored so far, or null if none are. */
function averageScore(scores: (InterviewScore | null)[]): number | null {
  const scored = scores.filter((score): score is InterviewScore => score !== null);
  if (scored.length === 0) return null;
  return scored.reduce<number>((sum, score) => sum + score, 0) / scored.length;
}

/**
 * Human Gate: the Interview. The user asks each question, compares the Candidate's answer
 * with the Sample Answer and scores it 1–5. The app never grades answers; the Fit label is
 * advice only.
 */
export function InterviewView({
  chosen,
  questions,
  review,
  scores,
  canScore,
  onScore,
  hired,
  onHire,
}: Props) {
  const currentScores = scores ?? questions.questions.map(() => null);
  const scoredCount = currentScores.filter((score) => score !== null).length;
  const allScored = scoredCount === questions.questions.length;
  const average = averageScore(currentScores);
  const failedChecks = review?.items.filter((item) => !item.passed) ?? [];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Interview: {chosen.candidate.name}</h2>
        <p className="text-sm text-slate-600">
          Ask each question, compare the answer with the Sample Answer, and score it from 1
          (weak) to 5 (excellent). The app doesn't grade answers.
        </p>
        <p className="mt-1 text-sm text-slate-600">
          <span className="font-medium text-slate-900">Aimed at their weak spots: </span>
          {questions.weak_spots.join("; ")}
        </p>
      </div>

      {failedChecks.length > 0 && (
        <div className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <span className="font-medium">The Reviewer flagged: </span>
            {failedChecks.map((item) => `${item.label}: ${item.note}`).join(" ")}
          </div>
        </div>
      )}

      <ol className="space-y-3">
        {questions.questions.map((question, index) => (
          <li key={index} className="rounded-md border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium">
                <span className="mr-2 text-slate-400">{index + 1}.</span>
                {question.question}
              </p>
              <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                {question.weak_spot}
              </span>
            </div>
            <div className="mt-2 flex items-start gap-2 rounded bg-slate-50 p-2 text-sm text-slate-700">
              <MessageSquareText className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
              <p>
                <span className="font-medium">Sample Answer: </span>
                {question.sample_answer}
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label={`Score for question ${index + 1}`}
              className="mt-3 flex items-center gap-1"
            >
              <span className="mr-2 text-sm text-slate-600">Score</span>
              {SCORE_CHOICES.map((choice) => {
                const selected = currentScores[index] === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!canScore}
                    onClick={() => onScore(index, choice)}
                    className={`size-8 rounded-md border text-sm font-medium disabled:opacity-40 ${
                      selected
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-300 bg-white hover:bg-slate-100"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-0 space-y-3 rounded-md border border-slate-900 bg-white p-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">
            Average:{" "}
            <span className="font-semibold">{average === null ? "–" : average.toFixed(1)}</span>{" "}
            <span className="text-slate-600">
              ({scoredCount} of {questions.questions.length} scored)
            </span>
          </span>
          {allScored && average !== null && (
            <span
              className={`rounded px-2 py-0.5 text-xs font-medium ${
                average >= FIT_THRESHOLD ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
              }`}
            >
              {average >= FIT_THRESHOLD ? "Fit" : "Not a fit"}
            </span>
          )}
          <span className="text-xs text-slate-500">
            Fit means an average of {FIT_THRESHOLD} or higher. It's advice only: you decide.
          </span>
        </div>
        {hired ? (
          <p className="text-sm font-medium text-green-800">
            You hired {chosen.candidate.name}. The Kickoff Summary is below.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canScore || !allScored}
              onClick={onHire}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40"
            >
              Hire {chosen.candidate.name}
            </button>
            {/* Interviewing another Candidate and ending the Run come in ticket 12. */}
            {["Interview another Candidate", "End the Run"].map((label) => (
              <button
                key={label}
                type="button"
                disabled
                title="Not built yet"
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
              >
                {label}
              </button>
            ))}
            {canScore && !allScored && (
              <span className="text-xs text-slate-500">Score every answer to decide.</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
