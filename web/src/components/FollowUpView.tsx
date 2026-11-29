import { MessageCircleQuestion } from "lucide-react";
import { useState } from "react";
import type { FollowUp } from "../api/types";
import { Badge, Button, StageCard } from "./ui";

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
  const answered = followUp.answer !== null;

  return (
    <StageCard
      id="stage-follow-up"
      title="One question about the Brief"
      subtitle="The Brief is too short to plan from, so the Project Reader asks one question. It won't ask again."
      badge={!answered ? <Badge tone="gate">Human Gate</Badge> : undefined}
      state={answered ? "completed" : "gate"}
      receipt={followUp.answer ?? undefined}
    >
      <div className="flex items-start gap-2.5 rounded-lg border border-hairline bg-canvas p-3.5">
        <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-petrol" aria-hidden />
        <p className="text-sm font-medium leading-relaxed text-ink">{followUp.question}</p>
      </div>

      {answered ? (
        <p className="max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          <span className="font-semibold text-ink">Your answer: </span>
          {followUp.answer}
        </p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (trimmed) onAnswer(trimmed);
          }}
        >
          <label htmlFor="follow-up-answer" className="block text-sm font-medium text-ink">
            Your answer
          </label>
          <textarea
            id="follow-up-answer"
            required
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            maxLength={MAX_ANSWER_CHARS}
            rows={3}
            placeholder="Share the missing context so the Project Reader can finish…"
            className="w-full rounded-lg border border-control-border bg-paper p-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/80 focus:border-petrol"
          />
          <Button type="submit" variant="primary" size="sm" disabled={!canAnswer || !trimmed}>
            Answer and continue
          </Button>
        </form>
      )}
    </StageCard>
  );
}
