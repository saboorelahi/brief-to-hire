import { CircleCheck, MessageCircleQuestion, Pencil, Undo2 } from "lucide-react";
import { useState } from "react";
import { MAX_TECHNOLOGY_QUESTIONS } from "../api/types";
import type {
  OwnTechnologyOption,
  TechnologyOption,
  TechnologyOptions,
  TechnologyQuestion,
} from "../api/types";
import { Badge, Button, StageCard } from "./ui";

type Props = {
  options: TechnologyOptions;
  picked: TechnologyOption | null;
  ownOption: OwnTechnologyOption | null;
  questions: TechnologyQuestion[];
  /** At the options Human Gate: the user may pick, edit, write or ask. */
  canChoose: boolean;
  onPick: (option: TechnologyOption) => void;
  onUseOwn: (option: OwnTechnologyOption) => void;
  onAsk: (question: string) => void;
  /** A choice is made and the Bench Matcher hasn't run: the technology can still change. */
  canChangeTechnology: boolean;
  /** The Bench Matcher has run: only a New Run can change the technology. */
  technologyLocked: boolean;
  onChangeTechnology: () => void;
  completed: boolean;
};

// Limits of the Pydantic fields in api/agents/tech_advisor.py: OwnTechnologyOption.name and
// .notes, and TechnologyQuestion.question.
const NAME_MAX = 120;
const NOTES_MAX = 1000;
const QUESTION_MAX = 500;

// Option names are unique: TechnologyOptions in api/agents/tech_advisor.py validates it.
function sameOption(a: TechnologyOption, b: TechnologyOption): boolean {
  return a.name === b.name;
}

/**
 * Human Gate: the Tech Advisor's options. The user can ask up to 3 questions about them, then
 * picks one as it is, edits one, or writes their own; the Tech Advisor checks an edited or
 * written option before planning. Until the Bench Matcher runs, the technology can change.
 */
export function TechnologyOptionsView(props: Props) {
  const { options, picked, ownOption, canChoose, onPick, onUseOwn, completed } = props;
  // The option being edited (its draft), or a new one being written; null when no form is open.
  const [draft, setDraft] = useState<OwnTechnologyOption | null>(null);
  const chosen = picked !== null || ownOption !== null;
  const chosenLabel = picked?.name ?? ownOption?.name ?? null;

  return (
    <StageCard
      id="stage-tech-options"
      title="Technology options"
      subtitle={
        picked
          ? `You picked ${picked.name}.`
          : ownOption
            ? `You chose your own option: ${ownOption.name}.`
            : "The client left the technology open. Ask the Tech Advisor up to three questions, then pick an option, edit one, or write your own."
      }
      badge={!chosen ? <Badge tone="gate">Human Gate</Badge> : undefined}
      headerAction={
        props.canChangeTechnology ? (
          <Button variant="secondary" size="sm" onClick={props.onChangeTechnology}>
            <Undo2 className="size-3.5" aria-hidden />
            Change technology
          </Button>
        ) : undefined
      }
      state={completed ? "completed" : !chosen ? "gate" : "active"}
      receipt={chosenLabel ? `Picked ${chosenLabel}` : undefined}
    >
      <ul className="space-y-3">
        {options.options.map((option, index) => {
          const isPicked = picked !== null && sameOption(picked, option);
          const wasEdited = ownOption?.edited_from === option.name;
          const dimmed = chosen && !isPicked && !wasEdited;
          return (
            <li
              key={option.name}
              className={`rounded-lg border p-4 transition-colors ${
                isPicked
                  ? "border-petrol bg-petrol-subtle/35 ring-1 ring-petrol/25"
                  : dimmed
                    ? "border-hairline bg-canvas"
                    : "border-hairline bg-paper"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-ink">
                  <span className="mr-2 font-mono text-xs tabular-nums text-ink-muted">
                    {index + 1}.
                  </span>
                  {option.name}
                </h3>
                {isPicked && (
                  <Badge tone="petrol">
                    <CircleCheck className="size-3.5" aria-hidden />
                    Picked
                  </Badge>
                )}
                {wasEdited && <Badge tone="neutral">Edited into your option</Badge>}
              </div>

              <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
                {option.summary}
              </p>

              <div className="mt-3 grid gap-3 border-t border-hairline/80 pt-3 sm:grid-cols-2">
                <div className="text-sm">
                  <div className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                    Why it fits
                  </div>
                  <p className="mt-1 leading-relaxed text-ink-secondary">{option.why}</p>
                </div>
                <div className="text-sm">
                  <div className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
                    Trade-offs
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 leading-relaxed text-ink-secondary">
                    {option.trade_offs.map((tradeOff, tradeOffIndex) => (
                      <li key={tradeOffIndex}>{tradeOff}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {!chosen && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline/80 pt-3.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onPick(option)}
                    disabled={!canChoose}
                  >
                    Pick this option
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        name: option.name,
                        notes: option.summary,
                        edited_from: option.name,
                      })
                    }
                    disabled={!canChoose}
                    aria-label={`Edit ${option.name}`}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                    Edit
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {ownOption && (
        <div className="rounded-lg border border-petrol bg-petrol-subtle/35 p-4 ring-1 ring-petrol/25">
          <div className="flex flex-wrap items-center gap-2">
            <CircleCheck className="size-4 text-petrol" aria-hidden />
            <h3 className="text-sm font-semibold text-ink">Your option: {ownOption.name}</h3>
          </div>
          {ownOption.notes && (
            <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
              {ownOption.notes}
            </p>
          )}
          <p className="mt-2 text-xs text-ink-muted">
            {ownOption.edited_from ? `Edited from ${ownOption.edited_from}. ` : "Written by you. "}
            The Tech Advisor checks it and points out risks before planning.
          </p>
        </div>
      )}

      {!chosen &&
        (draft ? (
          <OwnOptionForm
            key={draft.edited_from ?? "own"}
            draft={draft}
            canSubmit={canChoose}
            onCancel={() => setDraft(null)}
            onSubmit={(option) => {
              setDraft(null);
              onUseOwn(option);
            }}
          />
        ) : (
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDraft({ name: "", notes: "", edited_from: null })}
              disabled={!canChoose}
            >
              <Pencil className="size-3.5" aria-hidden />
              Write your own option
            </Button>
          </div>
        ))}

      <QuestionsToTheTechAdvisor
        questions={props.questions}
        canAsk={canChoose && !chosen}
        onAsk={props.onAsk}
      />

      {props.technologyLocked && (
        <p className="text-xs text-ink-muted">
          The Bench has been searched for this technology. To change it, start a New Run.
        </p>
      )}
    </StageCard>
  );
}

function OwnOptionForm({
  draft,
  canSubmit,
  onCancel,
  onSubmit,
}: {
  draft: OwnTechnologyOption;
  canSubmit: boolean;
  onCancel: () => void;
  onSubmit: (option: OwnTechnologyOption) => void;
}) {
  const [name, setName] = useState(draft.name);
  const [notes, setNotes] = useState(draft.notes);
  const editing = draft.edited_from !== null;

  return (
    <form
      className="space-y-3 rounded-lg border border-control-border bg-canvas p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          onSubmit({ name: name.trim(), notes: notes.trim(), edited_from: draft.edited_from });
        }
      }}
    >
      <h3 className="text-sm font-semibold text-ink">
        {editing ? `Edit ${draft.edited_from}` : "Write your own option"}
      </h3>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-ink">Technology</span>
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          placeholder="e.g. Vue + Laravel + MySQL"
          className="w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus:border-petrol"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-ink">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={NOTES_MAX}
          rows={2}
          placeholder="What each part is for, or why you prefer it"
          className="w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus:border-petrol"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={!canSubmit || !name.trim()}>
          Use this option
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function QuestionsToTheTechAdvisor({
  questions,
  canAsk,
  onAsk,
}: {
  questions: TechnologyQuestion[];
  canAsk: boolean;
  onAsk: (question: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const left = MAX_TECHNOLOGY_QUESTIONS - questions.length;
  const waiting = questions.at(-1)?.answer === null;

  return (
    <div className="space-y-3 rounded-lg border border-hairline bg-rail/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <MessageCircleQuestion className="size-4 text-petrol" aria-hidden />
          Questions for the Tech Advisor
        </h3>
        <span className="font-mono text-xs tabular-nums text-ink-muted">
          {left} of {MAX_TECHNOLOGY_QUESTIONS} left
        </span>
      </div>

      {questions.length > 0 && (
        <ol className="space-y-3 border-t border-hairline pt-3 text-sm">
          {questions.map((asked, index) => (
            <li key={index} className="space-y-1">
              <div className="font-medium text-ink">{asked.question}</div>
              <div className="max-w-[68ch] leading-relaxed text-ink-secondary">
                {asked.answer ?? "Waiting for the answer…"}
              </div>
            </li>
          ))}
        </ol>
      )}

      {left > 0 && canAsk && !waiting ? (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = question.trim();
            if (!trimmed) return;
            setQuestion("");
            onAsk(trimmed);
          }}
        >
          <label htmlFor="technology-question" className="sr-only">
            Your question about the options
          </label>
          <input
            id="technology-question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={QUESTION_MAX}
            placeholder="e.g. Which option is cheapest to run?"
            className="min-h-10 min-w-0 flex-1 rounded-lg border border-control-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus:border-petrol"
          />
          <Button type="submit" variant="secondary" size="sm" disabled={!question.trim()}>
            Ask ({left} left)
          </Button>
        </form>
      ) : (
        left === 0 && (
          <p className="text-xs text-ink-muted">
            You've asked {MAX_TECHNOLOGY_QUESTIONS} questions. Now pick, edit, or write an option.
          </p>
        )
      )}
    </div>
  );
}
