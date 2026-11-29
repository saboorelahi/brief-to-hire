import { CircleCheck, FilePenLine, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { PLACEHOLDER_LABEL } from "../api/types";
import type { EarlierInterview, RankedCandidate, RankingLevel } from "../api/types";
import { averageScore, fitLabel } from "../interviewScores";
import { Badge, Button, StageCard, type BadgeTone } from "./ui";

type Props = {
  ranked: RankedCandidate[];
  /** Candidates already interviewed and not hired; they can't be chosen again. */
  earlierInterviews: EarlierInterview[];
  chosenId: string | null;
  canChoose: boolean;
  onChoose: (candidateId: string) => void;
};

const RANKING_BADGES: Record<RankingLevel, { label: string; tone: BadgeTone }> = {
  strong: { label: "Strong on skills", tone: "emerald" },
  good: { label: "Good on skills", tone: "petrol" },
  partial: { label: "Partial on skills", tone: "gate" },
};

/** Human Gate: the Candidate Finder's ranking, from which the user chooses whom to interview. */
export function CandidateRankingView({
  ranked,
  earlierInterviews,
  chosenId,
  canChoose,
  onChoose,
}: Props) {
  const earlierAverage = useMemo(
    () =>
      new Map(
        earlierInterviews.map((earlier) => [
          earlier.candidate_id,
          averageScore(earlier.interview_scores),
        ]),
      ),
    [earlierInterviews],
  );

  const chosenEntry = ranked.find((entry) => entry.candidate.id === chosenId) ?? null;

  return (
    <StageCard
      id="candidates"
      title="Candidates"
      subtitle={
        <span className="inline-flex items-start gap-1.5">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-petrol" aria-hidden />
          <span>
            Ranked on skills and fit only: the Candidate Finder never saw names or locations. All
            Candidates are made-up sample people.
          </span>
        </span>
      }
      badge={!chosenId && canChoose ? <Badge tone="gate">Human Gate</Badge> : undefined}
      state={chosenId ? "completed" : canChoose ? "gate" : "active"}
      receipt={
        chosenEntry
          ? `Interviewing ${chosenEntry.candidate.name} (rank #${chosenEntry.rank})`
          : undefined
      }
    >
      {ranked.length === 0 && (
        <p className="text-sm text-ink-secondary">No sample Candidate fits the Focus Role.</p>
      )}

      <ol className="space-y-3">
        {ranked.map((entry) => {
          const { candidate } = entry;
          const isChosen = candidate.id === chosenId;
          const interviewedAverage = earlierAverage.get(candidate.id);
          const alreadyInterviewed = interviewedAverage != null;
          const receded = (chosenId !== null && !isChosen) || alreadyInterviewed;

          return (
            <li
              key={candidate.id}
              className={`rounded-lg border p-4 transition-colors ${
                isChosen
                  ? "border-petrol bg-petrol-subtle/35 ring-1 ring-petrol/25"
                  : entry.is_placeholder
                    ? "border-dashed border-gate-border bg-gate-subtle/40"
                    : receded
                      ? "border-hairline bg-canvas"
                      : "border-hairline bg-paper"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[15px] font-semibold text-ink">
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
                      #{entry.rank}
                    </span>
                    <span>{candidate.name}</span>
                  </h3>
                  <p className="mt-0.5 text-sm text-ink-secondary">
                    {candidate.headline} ·{" "}
                    <span className="tabular-nums">{candidate.years_experience} yrs</span>
                    {entry.is_placeholder ? "" : ` · ${candidate.location}`}
                  </p>
                </div>

                {entry.ranking_level === null ? (
                  <Badge tone="gate">Placeholder Candidate</Badge>
                ) : (
                  <Badge tone={RANKING_BADGES[entry.ranking_level].tone}>
                    {RANKING_BADGES[entry.ranking_level].label}
                  </Badge>
                )}
              </div>

              {entry.is_placeholder && (
                <p className="mt-3 flex items-start gap-2 rounded-lg border border-gate-border/70 bg-gate-subtle p-3 text-sm text-gate">
                  <FilePenLine className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{PLACEHOLDER_LABEL}</span>
                </p>
              )}

              {candidate.experience_summary && (
                <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
                  {candidate.experience_summary}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {candidate.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="rounded border border-hairline bg-canvas px-2 py-0.5 text-xs text-ink-secondary"
                  >
                    {skill.name} ({skill.level})
                  </span>
                ))}
              </div>

              <div className="mt-3 grid gap-2 border-t border-hairline/80 pt-3 text-sm sm:grid-cols-2">
                <p className="leading-relaxed text-ink-secondary">
                  <span className="font-semibold text-emerald">Strength: </span>
                  {entry.strength}
                </p>
                <p className="leading-relaxed text-ink-secondary">
                  <span className="font-semibold text-gate">Risk: </span>
                  {entry.risk}
                </p>
              </div>

              <div className="mt-3.5 border-t border-hairline/80 pt-3">
                {isChosen ? (
                  <Badge tone="petrol">
                    <CircleCheck className="size-3.5" aria-hidden />
                    Chosen for interview
                  </Badge>
                ) : alreadyInterviewed ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
                    <Badge tone="neutral">Interviewed · Not hired</Badge>
                    <span className="tabular-nums">
                      Average {interviewedAverage.toFixed(1)} of 5 ({fitLabel(interviewedAverage)})
                    </span>
                  </div>
                ) : (
                  !chosenId && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onChoose(candidate.id)}
                      disabled={!canChoose}
                    >
                      Interview this Candidate
                    </Button>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </StageCard>
  );
}
