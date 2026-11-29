import { Calendar, GraduationCap, UserCheck, UserSearch } from "lucide-react";
import type { ReactNode } from "react";
import type { BenchMatch, BenchMemberDecision, MatchType } from "../api/types";
import { Badge, Button, StageCard, type BadgeTone } from "./ui";

type Props = {
  benchMatch: BenchMatch;
  focusRole: string;
  /** Strong or Close Match Human Gate: the user's choice, once made. */
  decision: BenchMemberDecision | null;
  canDecide: boolean;
  onDecide: (decision: BenchMemberDecision) => void;
  completed: boolean;
};

const MATCH_STYLES: Record<MatchType, { label: string; tone: BadgeTone }> = {
  strong_match: { label: "Strong Match", tone: "emerald" },
  close_match: { label: "Close Match", tone: "gate" },
  no_match: { label: "No Match", tone: "neutral" },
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
export function BenchMatchView({
  benchMatch,
  focusRole,
  decision,
  canDecide,
  onDecide,
  completed,
}: Props) {
  const style = MATCH_STYLES[benchMatch.match_type];
  const member = benchMatch.bench_member;
  const isDecisionGate = member !== null && benchMatch.match_type !== "no_match" && decision === null;

  const receipt =
    benchMatch.match_type === "no_match"
      ? "No Match on Bench · Moving to Candidates"
      : member
        ? `${style.label}: ${member.name} · ${
            decision === "assign" ? "Assigned from Bench" : "Looking at Candidates"
          }`
        : style.label;

  return (
    <StageCard
      id="stage-bench"
      title="Staffing from the Bench"
      subtitle={`Searched the Bench (made-up sample people) for the Focus Role: ${focusRole}.`}
      badge={
        isDecisionGate && canDecide ? (
          <Badge tone="gate">Human Gate</Badge>
        ) : (
          <Badge tone={style.tone}>{style.label}</Badge>
        )
      }
      state={completed ? "completed" : isDecisionGate && canDecide ? "gate" : "active"}
      receipt={receipt}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={style.tone}>{style.label}</Badge>
        </div>

        <p className="max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          {benchMatch.reasoning}
        </p>

        {member && (
          <div className="space-y-3 rounded-lg border border-hairline bg-canvas p-4 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-ink">
                  {member.name} · {member.title}
                </h3>
                <p className="mt-0.5 text-ink-secondary">
                  <span className="capitalize">{member.seniority}</span> · {member.current_project}
                </p>
              </div>
              {benchMatch.start_date && (
                <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-border bg-emerald-subtle px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald">
                  <Calendar className="size-3.5 shrink-0" aria-hidden />
                  Can start {dateFormat.format(new Date(benchMatch.start_date))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {member.skills.map((skill, index) => (
                <span
                  key={index}
                  className="rounded border border-hairline bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                >
                  {skill.name} ({skill.level})
                </span>
              ))}
            </div>
          </div>
        )}

        {benchMatch.skill_gaps.length > 0 && (
          <div className="rounded-lg border border-gate-border/70 bg-gate-subtle px-3.5 py-3 text-sm text-gate">
            <span className="font-semibold">Skill gap to cover with training: </span>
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
    </StageCard>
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
    <div className="space-y-3 border-t border-hairline pt-4">
      {decision === null ? (
        <>
          <p className="max-w-[68ch] text-sm leading-relaxed text-ink">
            {copy.question(name)}{" "}
            <span className="text-ink-muted">Bench Members are never interviewed.</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="primary"
              size="md"
              disabled={!canDecide}
              onClick={() => onDecide("assign")}
            >
              {copy.assignIcon}
              {copy.assign(name)}
            </Button>
            <Button
              variant="secondary"
              size="md"
              disabled={!canDecide}
              onClick={() => onDecide("look_at_candidates")}
            >
              <UserSearch className="size-4" aria-hidden />
              {copy.skip}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-sm font-medium text-ink">
          {decision === "assign" ? copy.assigned(name) : copy.skipped(name)}
        </p>
      )}
    </div>
  );
}
