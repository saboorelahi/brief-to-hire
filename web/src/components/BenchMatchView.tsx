import { GraduationCap, UserSearch } from "lucide-react";
import type { BenchMatch, CloseMatchDecision, MatchType } from "../api/types";

type Props = {
  benchMatch: BenchMatch;
  focusRole: string;
  /** Close Match Human Gate: the user's choice, once made. */
  decision: CloseMatchDecision | null;
  canDecide: boolean;
  onDecide: (decision: CloseMatchDecision) => void;
};

const MATCH_STYLES: Record<MatchType, { label: string; className: string }> = {
  strong_match: { label: "Strong Match", className: "bg-green-100 text-green-800" },
  close_match: { label: "Close Match", className: "bg-amber-100 text-amber-800" },
  no_match: { label: "No Match", className: "bg-slate-200 text-slate-800" },
};

// Dates arrive as "YYYY-MM-DD", which JavaScript reads as UTC midnight; format in UTC so
// browsers west of UTC don't show the day before.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * The Bench Matcher's result for the Focus Role: match type, Bench Member and skill gaps. For a
 * Close Match it is also a Human Gate: assign and train the Bench Member, or hire instead.
 */
export function BenchMatchView({ benchMatch, focusRole, decision, canDecide, onDecide }: Props) {
  const style = MATCH_STYLES[benchMatch.match_type];
  const member = benchMatch.bench_member;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Staffing from the Bench</h2>
        <p className="text-sm text-slate-600">
          Searched the Bench (made-up sample people) for the Focus Role: {focusRole}.
        </p>
      </div>

      <div className="space-y-3 rounded-md border border-slate-200 p-3">
        <span className={`inline-block rounded px-2 py-0.5 text-sm font-medium ${style.className}`}>
          {style.label}
        </span>
        <p className="text-sm text-slate-700">{benchMatch.reasoning}</p>

        {member && (
          <div className="rounded-md bg-slate-50 p-3 text-sm">
            <div className="font-medium">
              {member.name} · {member.title}
            </div>
            <div className="text-slate-600">
              {member.seniority} · {member.current_project}
            </div>
            {benchMatch.start_date && (
              <div className="mt-1 font-medium">
                Can start: {dateFormat.format(new Date(benchMatch.start_date))}
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-1">
              {member.skills.map((skill, index) => (
                <span key={index} className="rounded bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-slate-200">
                  {skill.name} ({skill.level})
                </span>
              ))}
            </div>
          </div>
        )}

        {benchMatch.skill_gaps.length > 0 && (
          <div className="text-sm">
            <span className="font-medium">Skill gap: </span>
            {benchMatch.skill_gaps.join(", ")}
          </div>
        )}

        {benchMatch.match_type === "strong_match" && member && (
          <p className="text-sm font-medium text-green-800">
            {member.name} is assigned to the Focus Role. Bench Members are never interviewed.
          </p>
        )}

        {benchMatch.match_type === "close_match" && member && (
          <div className="space-y-2 border-t border-slate-200 pt-3">
            {decision === null ? (
              <>
                <p className="text-sm">
                  Assign {member.name} and train them on the gap, or hire a Candidate instead?
                  Bench Members are never interviewed.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canDecide}
                    onClick={() => onDecide("assign_and_train")}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40"
                  >
                    <GraduationCap className="size-4" aria-hidden />
                    Assign and train {member.name}
                  </button>
                  <button
                    type="button"
                    disabled={!canDecide}
                    onClick={() => onDecide("hire_instead")}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40"
                  >
                    <UserSearch className="size-4" aria-hidden />
                    Hire a Candidate instead
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm font-medium">
                {decision === "assign_and_train"
                  ? `You chose to assign and train ${member.name}.`
                  : "You chose to hire a Candidate instead."}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
