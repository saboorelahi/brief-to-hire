import { memo } from "react";
import type { ProjectReading } from "../api/types";
import { Badge, StageCard } from "./ui";

type Props = {
  reading: ProjectReading;
  completed: boolean;
};

/** The Project Reader's result: needs, the skills they call for, and the technology decision. */
export const ProjectReadingView = memo(function ProjectReadingView({
  reading,
  completed,
}: Props) {
  const { technology } = reading;
  const receipt = `${reading.needs.length} project ${reading.needs.length === 1 ? "need" : "needs"} · Technology ${
    technology.status === "chosen"
      ? `chosen (${technology.chosen_technology})`
      : "open"
  }`;

  return (
    <StageCard
      id="stage-project-reading"
      title="What the project needs"
      subtitle={reading.summary}
      state={completed ? "completed" : "active"}
      receipt={receipt}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {reading.needs.map((need, needIndex) => (
          <li
            key={needIndex}
            className="rounded-lg border border-hairline bg-canvas p-3.5"
          >
            <h3 className="text-sm font-semibold text-ink">{need.name}</h3>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {need.skills.map((skill, skillIndex) => (
                <span
                  key={skillIndex}
                  className="rounded border border-hairline bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                >
                  {skill}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-2 rounded-lg border border-hairline bg-canvas p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-ink">Technology decision</span>
          {technology.status === "chosen" ? (
            <Badge tone="emerald">Technology chosen: {technology.chosen_technology}</Badge>
          ) : (
            <Badge tone="petrol">Open — Tech Advisor suggests options</Badge>
          )}
        </div>
        <p className="max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
          {technology.reason}
        </p>
      </div>
    </StageCard>
  );
});
