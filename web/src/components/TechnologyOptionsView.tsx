import { CircleCheck } from "lucide-react";
import type { TechnologyOption, TechnologyOptions } from "../api/types";

type Props = {
  options: TechnologyOptions;
  picked: TechnologyOption | null;
  canPick: boolean;
  onPick: (option: TechnologyOption) => void;
};

function sameOption(a: TechnologyOption, b: TechnologyOption): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Human Gate: the Tech Advisor's options, one of which the user picks. */
export function TechnologyOptionsView({ options, picked, canPick, onPick }: Props) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Technology options</h2>
        <p className="text-sm text-slate-600">
          {picked
            ? `You picked ${picked.name}.`
            : "The client left the technology open. Pick the option to plan the team with."}
        </p>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {options.options.map((option, index) => {
          const isPicked = picked !== null && sameOption(picked, option);
          return (
            <li
              key={index}
              className={`flex flex-col rounded-md border p-3 ${
                isPicked ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
              } ${picked && !isPicked ? "opacity-50" : ""}`}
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
              <div className="mt-auto pt-3">
                {isPicked ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium">
                    <CircleCheck className="size-4" aria-hidden /> Picked
                  </span>
                ) : (
                  !picked && (
                    <button
                      type="button"
                      onClick={() => onPick(option)}
                      disabled={!canPick}
                      className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-40"
                    >
                      Pick this option
                    </button>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
