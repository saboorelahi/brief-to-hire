import { CircleCheck, MessageCircleQuestion, Pencil, Undo2 } from "lucide-react";
import { useState } from "react";
import { MAX_TECHNOLOGY_QUESTIONS } from "../api/types";
import type {
  OwnTechnologyOption,
  TechnologyOption,
  TechnologyOptions,
  TechnologyQuestion,
} from "../api/types";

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
};

// Limits of the Pydantic fields in api/agents/tech_advisor.py: OwnTechnologyOption.name and
// .notes, and TechnologyQuestion.question.
const NAME_MAX = 120;
const NOTES_MAX = 1000;
const QUESTION_MAX = 500;

function sameOption(a: TechnologyOption, b: TechnologyOption): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Human Gate: the Tech Advisor's options. The user can ask up to 3 questions about them, then
 * picks one as it is, edits one, or writes their own; the Tech Advisor checks an edited or
 * written option before planning. Until the Bench Matcher runs, the technology can change.
 */
export function TechnologyOptionsView(props: Props) {
  const { options, picked, ownOption, canChoose, onPick, onUseOwn } = props;
  // The option being edited (its draft), or a new one being written; null when no form is open.
  const [draft, setDraft] = useState<OwnTechnologyOption | null>(null);
  const chosen = picked !== null || ownOption !== null;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Technology options</h2>
        <p className="text-sm text-slate-600">
          {picked
            ? `You picked ${picked.name}.`
            : ownOption
              ? `You chose your own option: ${ownOption.name}.`
              : "The client left the technology open. Ask the Tech Advisor about the options, then pick one, edit one, or write your own."}
        </p>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {options.options.map((option, index) => {
          const isPicked = picked !== null && sameOption(picked, option);
          const wasEdited = ownOption?.edited_from === option.name;
          return (
            <li
              key={index}
              className={`flex flex-col rounded-md border p-3 ${
                isPicked ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
              } ${chosen && !isPicked && !wasEdited ? "opacity-50" : ""}`}
            >
              <div className="font-medium">{option.name}</div>
              <p className="mt-1 text-sm text-slate-700">{option.summary}</p>
              <p className="mt-2 text-sm">
                <span className="font-medium">Why: </span>
                {option.why}
              </p>
              <div className="mt-2 text-sm font-medium">Trade-offs</div>
              <ul className="list-disc pl-5 text-sm text-slate-700">
                {option.trade_offs.map((tradeOff, tradeOffIndex) => (
                  <li key={tradeOffIndex}>{tradeOff}</li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                {isPicked ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium">
                    <CircleCheck className="size-4" aria-hidden /> Picked
                  </span>
                ) : wasEdited ? (
                  <span className="text-sm font-medium">Edited into your option</span>
                ) : (
                  !chosen && (
                    <>
                      <button
                        type="button"
                        onClick={() => onPick(option)}
                        disabled={!canChoose}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-40"
                      >
                        Pick this option
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ name: option.name, notes: option.summary, edited_from: option.name })
                        }
                        disabled={!canChoose}
                        aria-label={`Edit ${option.name}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Pencil className="size-3.5" aria-hidden /> Edit
                      </button>
                    </>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {ownOption && (
        <div className="rounded-md border border-slate-900 p-3 ring-1 ring-slate-900">
          <div className="flex items-center gap-1 font-medium">
            <CircleCheck className="size-4" aria-hidden /> Your option: {ownOption.name}
          </div>
          {ownOption.notes && <p className="mt-1 text-sm text-slate-700">{ownOption.notes}</p>}
          <p className="mt-1 text-xs text-slate-500">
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
          <button
            type="button"
            onClick={() => setDraft({ name: "", notes: "", edited_from: null })}
            disabled={!canChoose}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-40"
          >
            <Pencil className="size-3.5" aria-hidden /> Write your own option
          </button>
        ))}

      <QuestionsToTheTechAdvisor
        questions={props.questions}
        canAsk={canChoose && !chosen}
        onAsk={props.onAsk}
      />

      {props.canChangeTechnology && (
        <button
          type="button"
          onClick={props.onChangeTechnology}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          <Undo2 className="size-3.5" aria-hidden /> Change technology
        </button>
      )}
      {props.technologyLocked && (
        <p className="text-xs text-slate-500">
          The Bench has been searched for this technology. To change it, start a New Run.
        </p>
      )}
    </section>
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
      className="space-y-2 rounded-md border border-slate-300 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) {
          onSubmit({ name: name.trim(), notes: notes.trim(), edited_from: draft.edited_from });
        }
      }}
    >
      <div className="font-medium">
        {editing ? `Edit ${draft.edited_from}` : "Write your own option"}
      </div>
      <label className="block text-sm">
        <span className="font-medium">Technology</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          placeholder="e.g. Vue + Laravel + MySQL"
          className="mt-1 w-full rounded-md border border-slate-300 p-2"
        />
      </label>
      <label className="block text-sm">
        <span className="font-medium">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={NOTES_MAX}
          rows={2}
          placeholder="What each part is for, or why you prefer it"
          className="mt-1 w-full rounded-md border border-slate-300 p-2"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!canSubmit || !name.trim()}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-40"
        >
          Use this option
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          Cancel
        </button>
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
    <div className="space-y-2 rounded-md bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <MessageCircleQuestion className="size-4" aria-hidden /> Questions for the Tech Advisor
      </div>
      {questions.length > 0 && (
        <ol className="space-y-2 text-sm">
          {questions.map((asked, index) => (
            <li key={index}>
              <div className="font-medium">{asked.question}</div>
              <div className="text-slate-700">{asked.answer ?? "Waiting for the answer…"}</div>
            </li>
          ))}
        </ol>
      )}
      {left > 0 && canAsk && !waiting ? (
        <form
          className="flex gap-2"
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
            className="min-w-0 flex-1 rounded-md border border-slate-300 p-2 text-sm"
          />
          <button
            type="submit"
            disabled={!question.trim()}
            className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40"
          >
            Ask ({left} left)
          </button>
        </form>
      ) : (
        left === 0 && (
          <p className="text-xs text-slate-600">
            You've asked {MAX_TECHNOLOGY_QUESTIONS} questions. Now pick, edit or write an option.
          </p>
        )
      )}
    </div>
  );
}
