import { CircleCheck, MessageCircleQuestion, Pencil, Undo2 } from "lucide-react";
import { useId, useState } from "react";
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

/** Text as a form field returns it: trimmed, with the line endings a textarea uses. */
function normalised(text: string): string {
  return text.replace(/\r\n?/g, "\n").trim();
}

function subtitle(picked: TechnologyOption | null, ownOption: OwnTechnologyOption | null): string {
  if (picked) return `You picked ${picked.name}.`;
  if (ownOption?.edited_from === ownOption?.name && ownOption) {
    return `You edited the notes of ${ownOption.name}.`;
  }
  if (ownOption?.edited_from) return `You edited ${ownOption.edited_from} into ${ownOption.name}.`;
  if (ownOption) return `You chose your own option: ${ownOption.name}.`;
  return "The Brief leaves the technology open. Ask the Tech Advisor up to three questions, then pick an option, edit one, or write your own.";
}

/** Move focus to an option's Edit button, or to its card when the button is disabled. */
function focusOption(optionName: string) {
  requestAnimationFrame(() => {
    const name = CSS.escape(optionName);
    const edit = document.querySelector<HTMLButtonElement>(`[data-edit-option="${name}"]`);
    if (edit && !edit.disabled) edit.focus();
    else document.querySelector<HTMLElement>(`[data-option-card="${name}"]`)?.focus();
  });
}

/**
 * Human Gate: the Tech Advisor's options. The user can ask up to 3 questions about them, then
 * picks one as it is, edits one, or writes their own; the Tech Advisor checks an edited or
 * written option before planning. Until the Bench Matcher runs, the technology can change.
 */
export function TechnologyOptionsView(props: Props) {
  const { options, picked, ownOption, canChoose, onPick, onUseOwn, completed } = props;
  // The suggested option being edited in its card, by name; null when none is.
  const [editing, setEditing] = useState<string | null>(null);
  // The "Write your own option" form below the list is open.
  const [writingOwn, setWritingOwn] = useState(false);
  const chosen = picked !== null || ownOption !== null;
  const receipt = picked
    ? `Picked ${picked.name}`
    : ownOption?.edited_from
      ? `Edited into ${ownOption.name}`
      : ownOption
        ? `Your option: ${ownOption.name}`
        : undefined;
  // An edited option shows on the card it was edited from; a written one gets its own box.
  const editedOption = options.options.find((option) => option.name === ownOption?.edited_from);

  function stopEditing(optionName: string) {
    setEditing(null);
    focusOption(optionName);
  }

  return (
    <StageCard
      id="stage-tech-options"
      title="Technology options"
      subtitle={subtitle(picked, ownOption)}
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
      receipt={receipt}
    >
      <ul className="space-y-3">
        {options.options.map((option, index) => {
          const isPicked = picked !== null && sameOption(picked, option);
          const wasEdited = editedOption?.name === option.name;
          const isEditing = editing === option.name;
          const anotherIsEditing = editing !== null && !isEditing;
          const dimmed = (chosen && !isPicked && !wasEdited) || anotherIsEditing;
          return (
            <li
              key={option.name}
              tabIndex={-1}
              data-option-card={option.name}
              className={`rounded-lg outline-none border p-4 transition-colors ${
                isPicked || wasEdited
                  ? "border-petrol bg-petrol-subtle/35 ring-1 ring-petrol/25"
                  : isEditing
                    ? "border-petrol-border bg-paper ring-1 ring-petrol-border/60"
                    : dimmed
                      ? "border-hairline bg-canvas opacity-70"
                      : "border-hairline bg-paper"
              }`}
            >
              {isEditing ? (
                <EditOptionInPlace
                  option={option}
                  index={index}
                  canSubmit={canChoose}
                  onCancel={() => stopEditing(option.name)}
                  onSubmit={(edited) => {
                    setEditing(null);
                    focusOption(option.name);
                    // Nothing changed: that is a pick, with no Technology Check.
                    const unchanged =
                      normalised(edited.name) === normalised(option.name) &&
                      normalised(edited.notes) === normalised(option.summary);
                    if (unchanged) {
                      onPick(option);
                    } else {
                      onUseOwn(edited);
                    }
                  }}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-ink">
                      <span className="mr-2 font-mono text-xs tabular-nums text-ink-muted">
                        {index + 1}.
                      </span>
                      {wasEdited && ownOption ? ownOption.name : option.name}
                    </h3>
                    {isPicked && (
                      <Badge tone="petrol">
                        <CircleCheck className="size-3.5" aria-hidden />
                        Picked
                      </Badge>
                    )}
                    {wasEdited && (
                      <Badge tone="petrol">
                        <Pencil className="size-3.5" aria-hidden />
                        Edited
                      </Badge>
                    )}
                  </div>

                  {wasEdited && ownOption ? (
                    <>
                      {ownOption.notes && (
                        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
                          {ownOption.notes}
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-ink-muted">
                        Edited from {option.name}. The Tech Advisor checks it and points out
                        risks before planning.
                      </p>
                    </>
                  ) : (
                    <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
                      {option.summary}
                    </p>
                  )}

                  {/* The Tech Advisor's reasons describe its own option, not the user's edit. */}
                  {!wasEdited && <OptionReasons option={option} />}

                  {!chosen && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline/80 pt-3.5">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onPick(option)}
                        disabled={!canChoose || anotherIsEditing}
                      >
                        Pick this option
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setEditing(option.name)}
                        disabled={!canChoose || anotherIsEditing || writingOwn}
                        aria-label={`Edit ${option.name}`}
                        data-edit-option={option.name}
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </Button>
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      {ownOption && !editedOption && (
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
        (writingOwn ? (
          <OwnOptionForm
            canSubmit={canChoose}
            onCancel={() => setWritingOwn(false)}
            onSubmit={(option) => {
              setWritingOwn(false);
              onUseOwn(option);
            }}
          />
        ) : (
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setWritingOwn(true)}
              disabled={!canChoose || editing !== null}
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

/** "Why it fits" and "Trade-offs" of a suggested option, shown on its card. */
function OptionReasons({ option }: { option: TechnologyOption }) {
  return (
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
  );
}

/**
 * A suggested option's card while the user edits it: the name and summary become fields, and
 * the Tech Advisor's reasons stay visible for reference. Esc cancels.
 */
function EditOptionInPlace({
  option,
  index,
  canSubmit,
  onCancel,
  onSubmit,
}: {
  option: TechnologyOption;
  index: number;
  canSubmit: boolean;
  onCancel: () => void;
  onSubmit: (option: OwnTechnologyOption) => void;
}) {
  const [name, setName] = useState(option.name);
  // The backend caps notes at NOTES_MAX; a long summary would otherwise fail on submit.
  const [notes, setNotes] = useState(option.summary.slice(0, NOTES_MAX));
  const nameId = useId();
  const notesId = useId();

  return (
    <form
      aria-label={`Edit ${option.name}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          onSubmit({ name: name.trim(), notes: notes.trim(), edited_from: option.name });
        }
      }}
    >
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs tabular-nums text-ink-muted">{index + 1}.</span>
        <label htmlFor={nameId} className="sr-only">
          Technology
        </label>
        <input
          id={nameId}
          required
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          className="min-w-0 flex-1 rounded-lg border border-control-border bg-paper px-3 py-1.5 text-[15px] font-semibold text-ink focus:border-petrol"
        />
        <Badge tone="gate">
          <Pencil className="size-3.5" aria-hidden />
          Editing
        </Badge>
      </div>

      <label htmlFor={notesId} className="mt-3 block text-xs font-medium text-ink-muted">
        Notes (optional)
      </label>
      <textarea
        id={notesId}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        maxLength={NOTES_MAX}
        rows={3}
        placeholder="What each part is for, or why you prefer it"
        className="mt-1 w-full rounded-lg border border-control-border bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted/80 focus:border-petrol"
      />

      <OptionReasons option={option} />

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline/80 pt-3.5">
        <Button type="submit" variant="primary" size="sm" disabled={!canSubmit || !name.trim()}>
          Use this option
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <span className="text-xs text-ink-muted">
          The Tech Advisor checks an edited option before planning.
        </span>
      </div>
    </form>
  );
}

/** "Write your own option": a new option, below the list. */
function OwnOptionForm({
  canSubmit,
  onCancel,
  onSubmit,
}: {
  canSubmit: boolean;
  onCancel: () => void;
  onSubmit: (option: OwnTechnologyOption) => void;
}) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <form
      className="space-y-3 rounded-lg border border-control-border bg-canvas p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          onSubmit({ name: name.trim(), notes: notes.trim(), edited_from: null });
        }
      }}
    >
      <h3 className="text-sm font-semibold text-ink">Write your own option</h3>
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
