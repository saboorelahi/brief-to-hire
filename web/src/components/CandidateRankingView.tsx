import { CircleCheck, FilePenLine, ShieldCheck } from "lucide-react";
import { PLACEHOLDER_LABEL } from "../api/types";
import type { EarlierInterview, RankedCandidate, RankingLevel } from "../api/types";
import { averageScore, fitLabel } from "../interviewScores";

type Props = {
  ranked: RankedCandidate[];
  /** Candidates already interviewed and not hired; they can't be chosen again. */
  earlierInterviews: EarlierInterview[];
  chosenId: string | null;
  canChoose: boolean;
  onChoose: (candidateId: string) => void;
};

const RANKING_STYLES: Record<RankingLevel, string> = {
  strong: "bg-green-100 text-green-800",
  good: "bg-sky-100 text-sky-800",
  partial: "bg-amber-100 text-amber-800",
};

/** Human Gate: the Candidate Finder's ranking, from which the user chooses whom to interview. */
export function CandidateRankingView({
  ranked,
  earlierInterviews,
  chosenId,
  canChoose,
  onChoose,
}: Props) {
  const earlierAverage = new Map(
    earlierInterviews.map((earlier) => [earlier.candidate_id, averageScore(earlier.interview_scores)]),
  );
  return (
    <section id="candidates" className="scroll-mt-4 space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Candidates</h2>
        <p className="flex items-start gap-1 text-sm text-slate-600">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          Ranked on skills and fit only: the Candidate Finder never saw names or locations. All
          Candidates are made-up sample people.
        </p>
      </div>

      {ranked.length === 0 && (
        <p className="text-sm text-slate-600">No sample Candidate fits the Focus Role.</p>
      )}

      <ol className="space-y-3">
        {ranked.map((entry) => {
          const { candidate } = entry;
          const isChosen = candidate.id === chosenId;
          const interviewedAverage = earlierAverage.get(candidate.id);
          return (
            <li
              key={candidate.id}
              className={`rounded-md border p-3 ${
                isChosen
                  ? "border-slate-900 ring-1 ring-slate-900"
                  : entry.is_placeholder
                    ? "border-dashed border-amber-400"
                    : "border-slate-200"
              } ${(chosenId && !isChosen) || interviewedAverage != null ? "opacity-50" : ""}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="mr-2 text-slate-400">#{entry.rank}</span>
                  <span className="font-medium">{candidate.name}</span>
                  <span className="text-slate-600">
                    {" "}
                    · {candidate.headline} · {candidate.years_experience} yrs
                    {entry.is_placeholder ? "" : ` · ${candidate.location}`}
                  </span>
                </div>
                {entry.ranking_level === null ? (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                    Placeholder
                  </span>
                ) : (
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${RANKING_STYLES[entry.ranking_level]}`}
                  >
                    {entry.ranking_level} on skills
                  </span>
                )}
              </div>
              {entry.is_placeholder && (
                <p className="mt-2 flex items-start gap-2 rounded bg-amber-50 p-2 text-sm text-amber-900">
                  <FilePenLine className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{PLACEHOLDER_LABEL}</span>
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1">
                {candidate.skills.map((skill, index) => (
                  <span key={index} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                    {skill.name} ({skill.level})
                  </span>
                ))}
              </div>
              <p className="mt-2 text-sm">
                <span className="font-medium text-green-700">Strength: </span>
                {entry.strength}
              </p>
              <p className="text-sm">
                <span className="font-medium text-amber-700">Risk: </span>
                {entry.risk}
              </p>
              <div className="mt-3">
                {isChosen ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium">
                    <CircleCheck className="size-4" aria-hidden /> Chosen for interview
                  </span>
                ) : interviewedAverage != null ? (
                  <span className="text-sm text-slate-700">
                    Interviewed: {interviewedAverage.toFixed(1)} of 5,{" "}
                    {fitLabel(interviewedAverage)}. Not hired.
                  </span>
                ) : (
                  !chosenId && (
                    <button
                      type="button"
                      onClick={() => onChoose(candidate.id)}
                      disabled={!canChoose}
                      className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-40"
                    >
                      Interview this Candidate
                    </button>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
