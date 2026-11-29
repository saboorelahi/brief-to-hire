import { MessageCircleQuestion } from "lucide-react";
import { useState } from "react";
import type { FollowUp } from "../api/types";

type Props = {
  followUp: FollowUp;
  canAnswer: boolean;
  onAnswer: (answer: string) => void;
};

// The limit of FollowUp.answer in api/agents/project_reader.py.
const MAX_ANSWER_CHARS = 2000;

/** Human Gate: the Project Reader's one question about a Brief too thin to read. */
export function FollowUpView({ followUp, canAnswer, onAnswer }: Props) {
  const [answer, setAnswer] = useState("");
  const trimmed = answer.trim();

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">One question about the Brief</h2>
        <p className="text-sm text-slate-600">
          The Brief is too short to plan from, so the Project Reader asks one question. It
          won't ask again.
        </p>
      </div>
      <div className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 p-3">
        <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden />
        <p className="font-medium">{followUp.question}</p>
      </div>
      {followUp.answer !== null ? (
        <p className="text-sm text-slate-700">
          <span className="font-medium">Your answer: </span>
          {followUp.answer}
        </p>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed) onAnswer(trimmed);
          }}
        >
          <label htmlFor="follow-up-answer" className="sr-only">
            Your answer
          </label>
          <textarea
            id="follow-up-answer"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            maxLength={MAX_ANSWER_CHARS}
            rows={3}
            placeholder="Your answer"
            className="w-full rounded-md border border-slate-300 p-2 text-sm"
          />
          <button
            type="submit"
            disabled={!canAnswer || !trimmed}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
          >
            Answer
          </button>
        </form>
      )}
    </section>
  );
}
