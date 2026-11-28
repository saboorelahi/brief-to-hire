import { MessageSquareText } from "lucide-react";
import { FIT_THRESHOLD } from "../api/types";
import type {
  InterviewDecision,
  InterviewQuestions,
  InterviewQuestionsReview,
  InterviewScore,
  RankedCandidate,
} from "../api/types";
import { averageScore, fitLabel } from "../interviewScores";
import { ReviewerNotes } from "./ReviewerNotes";

type Props = {
  chosen: RankedCandidate;
  questions: InterviewQuestions;
  review: InterviewQuestionsReview | null;
  /** The Reviewer's failed check that sent the questions back once, if it did. */
  sendBack: InterviewQuestionsReview | null;
  scores: (InterviewScore | null)[] | null;
  canScore: boolean;
  onScore: (questionIndex: number, score: InterviewScore) => void;
  /** Set once the user chose Hire or End the Run; the Interview is then read-only. */
  decision: InterviewDecision | null;
  onHire: () => void;
  /** False when every ranked Candidate has been interviewed. */
  canInterviewAnother: boolean;
  onInterviewAnother: () => void;
  onEndRun: () => void;
};

const SCORE_CHOICES: InterviewScore[] = [1, 2, 3, 4, 5];

/**
 * Human Gate: the Interview. The user asks each question, compares the Candidate's answer
 * with the Sample Answer and scores it 1–5. The app never grades answers; the Fit label is
 * advice only.
 */
export function InterviewView({
  chosen,
  questions,
  review,
  sendBack,
  scores,
  canScore,
  onScore,
  decision,
  onHire,
  canInterviewAnother,
  onInterviewAnother,
  onEndRun,
}: Props) {
  const currentScores = scores ?? questions.questions.map(() => null);
  const scoredCount = currentScores.filter((score) => score !== null).length;
  const allScored = scoredCount === questions.questions.length;
  const canDecide = canScore && allScored;
  const average = averageScore(currentScores);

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

      <ReviewerNotes work="the interview questions" review={review} sendBack={sendBack} />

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
              {fitLabel(average)}
            </span>
          )}
          <span className="text-xs text-slate-500">
            Fit means an average of {FIT_THRESHOLD} or higher. It's advice only: you decide.
          </span>
        </div>
        {decision === "hire" ? (
          <p className="text-sm font-medium text-green-800">
            You hired {chosen.candidate.name}. The Kickoff Summary is below.
          </p>
        ) : decision === "end_run" ? (
          <p className="text-sm font-medium text-slate-800">
            You ended the Run without hiring. The Kickoff Summary below shows the Focus Role as
            still open.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canDecide}
              onClick={onHire}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40"
            >
              Hire {chosen.candidate.name}
            </button>
            <button
              type="button"
              disabled={!canDecide || !canInterviewAnother}
              title={canInterviewAnother ? undefined : "Every ranked Candidate has been interviewed"}
              onClick={onInterviewAnother}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
            >
              Interview another Candidate
            </button>
            <button
              type="button"
              disabled={!canDecide}
              onClick={onEndRun}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
            >
              End the Run
            </button>
            {canScore && !allScored && (
              <span className="text-xs text-slate-500">Score every answer to decide.</span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
