import { ArrowDown, Eye, EyeOff, MessageSquareText, PencilLine } from "lucide-react";
import { useId, useState } from "react";
import { FIT_THRESHOLD, QUESTION_CHANGE_MAX_CHARS } from "../api/types";
import type {
  InterviewDecision,
  InterviewQuestions,
  InterviewQuestionsReview,
  InterviewScore,
  QuestionChange,
  RankedCandidate,
} from "../api/types";
import { averageScore, fitLabel } from "../interviewScores";
import { ReviewerNotes } from "./ReviewerNotes";
import { Badge, Button, StageCard, scrollToElement } from "./ui";

type Props = {
  chosen: RankedCandidate;
  questions: InterviewQuestions;
  review: InterviewQuestionsReview | null;
  /** The Reviewer's failed check that sent the questions back once, if it did. */
  sendBack: InterviewQuestionsReview | null;
  /** The user's one request for different questions for this Candidate, if made. */
  questionChange: QuestionChange | null;
  /** Whether the Interviewer has changed the questions as the user asked. */
  questionsChanged: boolean;
  onChangeQuestions: (note: string) => void;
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

const SCORE_CHOICES: { value: InterviewScore; label: string }[] = [
  { value: 1, label: "1 — Weak" },
  { value: 2, label: "2 — Below bar" },
  { value: 3, label: "3 — Solid" },
  { value: 4, label: "4 — Strong" },
  { value: 5, label: "5 — Excellent" },
];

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
  questionChange,
  questionsChanged,
  onChangeQuestions,
  scores,
  canScore,
  onScore,
  decision,
  onHire,
  canInterviewAnother,
  onInterviewAnother,
  onEndRun,
}: Props) {
  const [showSampleAnswers, setShowSampleAnswers] = useState(true);
  const allInterviewedHintId = useId();

  const currentScores = scores ?? questions.questions.map(() => null);
  const totalQuestions = questions.questions.length;
  const scoredCount = currentScores.filter((score) => score !== null).length;
  const allScored = scoredCount === totalQuestions;
  const canDecide = canScore && allScored;
  const average = averageScore(currentScores);
  const firstUnscoredIndex = currentScores.findIndex((score) => score === null);
  const progressPct = totalQuestions > 0 ? Math.round((scoredCount / totalQuestions) * 100) : 0;

  const completed = decision !== null;
  const receipt =
    decision === "hire"
      ? `Hired ${chosen.candidate.name}${average !== null ? ` · ${average.toFixed(1)}/5 (${fitLabel(average)})` : ""}`
      : decision === "end_run"
        ? `Ended Run without hiring · Focus Role remains open`
        : undefined;

  return (
    <StageCard
      id="stage-interview"
      title={`Interview: ${chosen.candidate.name}`}
      subtitle="Ask each question, compare the Candidate's answer with the Sample Answer, and score it from 1 (Weak) to 5 (Excellent). The app doesn't grade answers."
      badge={!completed && canScore ? <Badge tone="gate">Human Gate</Badge> : undefined}
      headerAction={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowSampleAnswers((prev) => !prev)}
          aria-pressed={showSampleAnswers}
        >
          {showSampleAnswers ? (
            <>
              <EyeOff className="size-3.5" aria-hidden />
              Hide Sample Answers
            </>
          ) : (
            <>
              <Eye className="size-3.5" aria-hidden />
              Show Sample Answers
            </>
          )}
        </Button>
      }
      state={completed ? "completed" : canScore ? "gate" : "active"}
      receipt={receipt}
    >
      {/* Candidate Context & Scoring Progress Strip */}
      <div className="space-y-3 rounded-lg border border-hairline bg-canvas p-4 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="font-semibold text-ink">{chosen.candidate.headline}</span>
            <span className="text-ink-secondary">
              {" "}
              · <span className="tabular-nums">{chosen.candidate.years_experience} yrs</span>
            </span>
          </div>
          <span className="font-mono text-xs font-medium tabular-nums text-ink-secondary">
            {scoredCount} / {totalQuestions} scored
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-hairline" aria-hidden>
          <div
            className="h-full rounded-full bg-petrol transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-relaxed text-ink-secondary">
          <span>
            <span className="font-semibold text-ink">Weak spots targeted: </span>
            {questions.weak_spots.join("; ")}
          </span>
          {canScore && firstUnscoredIndex !== -1 && (
            <button
              type="button"
              onClick={() =>
                scrollToElement(
                  document.getElementById(`interview-q-${firstUnscoredIndex}`),
                  "center",
                )
              }
              className="inline-flex shrink-0 items-center gap-1 font-medium text-petrol underline hover:text-petrol-hover"
            >
              Next unscored (Q{firstUnscoredIndex + 1})
              <ArrowDown className="size-3" aria-hidden />
            </button>
          )}
        </div>
      </div>

      {questionsChanged ? (
        // Changed questions are checked once: any concern goes to the Kickoff Summary.
        <ReviewerNotes work="the changed questions" review={review} sendBack={null} carried />
      ) : (
        <ReviewerNotes work="the interview questions" review={review} sendBack={sendBack} />
      )}

      {questionChange ? (
        <p className="flex items-start gap-2 text-sm text-ink-secondary">
          <PencilLine className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
          <span>
            <span className="font-semibold text-ink">You asked for: </span>
            {questionChange.note || "different questions on the same weak spots"}
          </span>
        </p>
      ) : (
        canScore &&
        scoredCount === 0 && <ChangeQuestionsBar onChangeQuestions={onChangeQuestions} />
      )}

      <ol className="space-y-3.5">
        {questions.questions.map((question, index) => {
          const isScored = currentScores[index] !== null;
          const radioName = `interview-score-${chosen.candidate.id}-${index}`;

          return (
            <li
              key={index}
              id={`interview-q-${index}`}
              className={`scroll-mt-36 rounded-lg border p-4 transition-colors ${
                isScored ? "border-hairline bg-canvas/55" : "border-hairline bg-paper"
              }`}
            >
              {/* Phones: weak spot sits under the question. sm+: side by side, the badge capped
                  so a long weak spot wraps instead of squeezing the question. */}
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between">
                <h3 className="w-full min-w-0 text-[15px] font-medium leading-snug text-ink sm:w-auto sm:flex-1">
                  <span className="mr-2 font-mono text-xs font-semibold tabular-nums text-ink-muted">
                    Q{index + 1}
                  </span>
                  {question.question}
                </h3>
                <Badge tone="neutral" className="max-w-full whitespace-normal! sm:max-w-[40%]">
                  {question.weak_spot}
                </Badge>
              </div>

              {showSampleAnswers && (
                <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-rail/75 p-3 text-sm leading-relaxed text-ink-secondary">
                  <MessageSquareText
                    className="mt-0.5 size-4 shrink-0 text-ink-muted"
                    aria-hidden
                  />
                  <p className="max-w-[68ch]">
                    <span className="font-semibold text-ink">Sample Answer: </span>
                    {question.sample_answer}
                  </p>
                </div>
              )}

              <fieldset className="mt-3.5 border-t border-hairline/80 pt-3">
                <legend className="sr-only">Score for question {index + 1} (1 Weak to 5 Excellent)</legend>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-muted">1 Weak</span>
                  <div className="flex items-center gap-1.5">
                    {SCORE_CHOICES.map((choice) => {
                      const selected = currentScores[index] === choice.value;
                      return (
                        <label key={choice.value} className="relative">
                          <input
                            type="radio"
                            name={radioName}
                            value={choice.value}
                            checked={selected}
                            disabled={!canScore}
                            aria-label={choice.label}
                            onChange={() => onScore(index, choice.value)}
                            className="peer sr-only"
                          />
                          <span
                            className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg border font-mono text-sm font-medium tabular-nums transition-colors duration-150 sm:min-h-9 sm:min-w-9 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-petrol ${
                              !canScore ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                            } ${
                              selected
                                ? "border-obsidian bg-obsidian text-paper"
                                : "border-control-border bg-paper text-ink hover:border-petrol hover:bg-petrol-subtle/50"
                            }`}
                          >
                            {choice.value}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <span className="text-xs font-medium text-ink-muted">5 Excellent</span>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {/* Sticky only while actively scoring; settles cleanly once decided */}
      <div
        className={`space-y-3 rounded-xl border p-4 ${
          decision === null
            ? "sticky bottom-3 z-10 border-obsidian/80 bg-paper shadow-[0_-4px_20px_-4px_rgba(15,26,43,0.14)]"
            : "border-hairline bg-canvas"
        }`}
      >
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="text-ink-secondary">
              Average:{" "}
              <span className="font-mono text-base font-semibold tabular-nums text-ink">
                {average === null ? "–" : average.toFixed(1)}
              </span>{" "}
              <span className="tabular-nums text-ink-muted">
                ({scoredCount} of {totalQuestions} scored)
              </span>
            </span>
            {allScored && average !== null && (
              <Badge tone={average >= FIT_THRESHOLD ? "emerald" : "crimson"}>
                {fitLabel(average)}
              </Badge>
            )}
          </div>
          <span className="text-xs text-ink-muted">
            Fit is {FIT_THRESHOLD}+ average · advice only, you decide.
          </span>
        </div>

        {decision === "hire" ? (
          <p className="text-sm font-medium text-emerald">
            You hired {chosen.candidate.name}. The Kickoff Summary is below.
          </p>
        ) : decision === "end_run" ? (
          <p className="text-sm font-medium text-ink">
            You ended the Run without hiring. The Kickoff Summary below shows the Focus Role as
            still open.
          </p>
        ) : (
          <div className="space-y-2 border-t border-hairline pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" disabled={!canDecide} onClick={onHire}>
                Hire {chosen.candidate.name}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!canDecide || !canInterviewAnother}
                aria-describedby={!canInterviewAnother ? allInterviewedHintId : undefined}
                onClick={onInterviewAnother}
              >
                Interview another Candidate
              </Button>
              <Button variant="quiet" size="sm" disabled={!canDecide} onClick={onEndRun}>
                End the Run
              </Button>
            </div>
            {canScore && !allScored && (
              <p className="text-xs text-ink-muted">Score every answer to unlock hiring decisions.</p>
            )}
            {!canInterviewAnother && (
              <p id={allInterviewedHintId} className="text-xs text-ink-muted">
                Every ranked Candidate has been interviewed.
              </p>
            )}
          </div>
        )}
      </div>
    </StageCard>
  );
}

/**
 * Before scoring: ask the Interviewer once, in the user's own words, for different questions.
 * The note may be empty: then it means a different set on the same weak spots.
 *
 * One row: the text box and the button. On a phone the button wraps under the text box, so
 * the bar is at most two lines; the label is for screen readers, the placeholder says it.
 */
function ChangeQuestionsBar({ onChangeQuestions }: { onChangeQuestions: (note: string) => void }) {
  const [note, setNote] = useState("");
  const inputId = useId();

  return (
    <form
      className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-canvas p-3"
      onSubmit={(event) => {
        event.preventDefault();
        onChangeQuestions(note.trim());
      }}
    >
      <label htmlFor={inputId} className="sr-only">
        Change the questions (optional, once for this Candidate)
      </label>
      <input
        id={inputId}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={QUESTION_CHANGE_MAX_CHARS}
        placeholder='Change the questions? e.g. "harder", "more on system design", "fewer theory questions"'
        className="min-h-10 min-w-0 flex-1 basis-60 rounded-lg border border-control-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus:border-petrol"
      />
      <Button type="submit" variant="secondary" size="sm">
        Ask the Interviewer
      </Button>
    </form>
  );
}
