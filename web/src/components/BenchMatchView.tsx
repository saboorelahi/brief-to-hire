import { GraduationCap, UserCheck, UserSearch } from "lucide-react";
import type { ReactNode } from "react";
import type { BenchMatch, BenchMemberDecision, MatchType } from "../api/types";

type Props = {
  benchMatch: BenchMatch;
  focusRole: string;
  /** Strong or Close Match Human Gate: the user's choice, once made. */
  decision: BenchMemberDecision | null;
  canDecide: boolean;
  onDecide: (decision: BenchMemberDecision) => void;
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
 * Strong or Close Match it is also a Human Gate: assign the Bench Member (and train them, for a
 * Close Match), or look at Candidates instead.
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

        {member && benchMatch.match_type !== "no_match" && (
          <BenchMemberDecisionPanel
            matchType={benchMatch.match_type}
            name={member.name}
            decision={decision}
            canDecide={canDecide}
            onDecide={onDecide}
          />
        )}
      </div>
    </section>
  );
}

type MatchedType = Exclude<MatchType, "no_match">;

/** What the Bench Member decision says for each kind of match. */
const DECISION_COPY: Record<
  MatchedType,
  {
    question: (name: string) => string;
    assignIcon: ReactNode;
    assign: (name: string) => string;
    skip: string;
    assigned: (name: string) => string;
    skipped: (name: string) => string;
  }
> = {
  strong_match: {
    question: (name) =>
      `Assign ${name} to the Focus Role, or look at Candidates instead (for example if you know they aren't right for this client)?`,
    assignIcon: <UserCheck className="size-4" aria-hidden />,
    assign: (name) => `Assign ${name}`,
    skip: "Look at Candidates instead",
    assigned: (name) => `You assigned ${name} to the Focus Role.`,
    skipped: (name) => `You chose to look at Candidates instead of ${name}.`,
  },
  close_match: {
    question: (name) => `Assign ${name} and train them on the gap, or hire a Candidate instead?`,
    assignIcon: <GraduationCap className="size-4" aria-hidden />,
    assign: (name) => `Assign and train ${name}`,
    skip: "Hire a Candidate instead",
    assigned: (name) => `You chose to assign and train ${name}.`,
    skipped: () => "You chose to hire a Candidate instead.",
  },
};

/** Human Gate for a Strong or Close Match: assign the Bench Member, or look at Candidates. */
function BenchMemberDecisionPanel({
  matchType,
  name,
  decision,
  canDecide,
  onDecide,
}: {
  matchType: MatchedType;
  name: string;
  decision: BenchMemberDecision | null;
  canDecide: boolean;
  onDecide: (decision: BenchMemberDecision) => void;
}) {
  const copy = DECISION_COPY[matchType];
  return (
    <div className="space-y-2 border-t border-slate-200 pt-3">
      {decision === null ? (
        <>
          <p className="text-sm">
            {copy.question(name)} Bench Members are never interviewed.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canDecide}
              onClick={() => onDecide("assign")}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40"
            >
              {copy.assignIcon}
              {copy.assign(name)}
            </button>
            <button
              type="button"
              disabled={!canDecide}
              onClick={() => onDecide("look_at_candidates")}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40"
            >
              <UserSearch className="size-4" aria-hidden />
              {copy.skip}
            </button>
          </div>
        </>
      ) : (
        <p className="text-sm font-medium">
          {decision === "assign" ? copy.assigned(name) : copy.skipped(name)}
        </p>
      )}
    </div>
  );
}
