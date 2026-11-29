import { CircleAlert, CircleCheck } from "lucide-react";
import { memo } from "react";
import type { TechnologyCheck } from "../api/types";
import { Badge, StageCard } from "./ui";

type Props = {
  check: TechnologyCheck;
  completed: boolean;
};

/** The Tech Advisor's check of a chosen technology: verdict, reasons and risks. */
export const TechnologyCheckView = memo(function TechnologyCheckView({
  check,
  completed,
}: Props) {
  return (
    <StageCard
      id="stage-tech-check"
      title="Technology check"
      subtitle={
        check.user_option
          ? "You edited or wrote your own option, so the Tech Advisor checked it before planning."
          : "The Brief names the technology, so the Tech Advisor checked it instead of suggesting options."
      }
      state={completed ? "completed" : "active"}
      receipt={`${check.technology} · ${check.makes_sense ? "Makes sense" : "Has concerns"}`}
    >
      <div className="space-y-4 rounded-lg border border-hairline bg-canvas p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-[15px] font-semibold text-ink">{check.technology}</h3>
          {check.makes_sense ? (
            <Badge tone="emerald">
              <CircleCheck className="size-3.5" aria-hidden />
              Makes sense
            </Badge>
          ) : (
            <Badge tone="gate">
              <CircleAlert className="size-3.5" aria-hidden />
              Has concerns
            </Badge>
          )}
        </div>

        <p className="max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          {check.assessment}
        </p>

        {check.risks.length > 0 && (
          <div className="border-t border-hairline pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
              Risks to monitor
            </h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-secondary">
              {check.risks.map((risk, index) => (
                <li key={index}>{risk}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </StageCard>
  );
});
