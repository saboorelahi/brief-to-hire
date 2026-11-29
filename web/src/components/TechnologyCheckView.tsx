import { CircleAlert, CircleCheck } from "lucide-react";
import type { TechnologyCheck } from "../api/types";

type Props = {
  check: TechnologyCheck;
};

/** The Tech Advisor's check of a chosen technology: verdict, reasons and risks. */
export function TechnologyCheckView({ check }: Props) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Technology check</h2>
        <p className="text-sm text-slate-600">
          {check.user_option
            ? "You edited or wrote your own option, so the Tech Advisor checked it before planning."
            : "The client chose the technology, so the Tech Advisor checked it instead of suggesting options."}
        </p>
      </div>

      <div className="space-y-3 rounded-md border border-slate-200 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{check.technology}</span>
          {check.makes_sense ? (
            <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
              <CircleCheck className="size-3.5" aria-hidden /> Makes sense
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              <CircleAlert className="size-3.5" aria-hidden /> Has concerns
            </span>
          )}
        </div>
        <p className="text-sm text-slate-700">{check.assessment}</p>
        <div>
          <div className="text-sm font-medium">Risks</div>
          <ul className="list-disc pl-5 text-sm text-slate-700">
            {check.risks.map((risk, index) => (
              <li key={index}>{risk}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
