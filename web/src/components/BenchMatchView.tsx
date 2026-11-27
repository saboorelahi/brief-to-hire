import type { BenchMatch, MatchType } from "../api/types";

type Props = {
  benchMatch: BenchMatch;
  focusRole: string;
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

/** The Bench Matcher's result for the Focus Role: match type, Bench Member and skill gaps. */
export function BenchMatchView({ benchMatch, focusRole }: Props) {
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
      </div>
    </section>
  );
}
