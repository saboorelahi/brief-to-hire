import type { ProjectReading } from "../api/types";

type Props = {
  reading: ProjectReading;
};

/** The Project Reader's result: needs, the skills they call for, and the technology decision. */
export function ProjectReadingView({ reading }: Props) {
  const { technology } = reading;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">What the project needs</h2>
        <p className="text-sm text-slate-600">{reading.summary}</p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {reading.needs.map((need, needIndex) => (
          <li key={needIndex} className="rounded-md border border-slate-200 p-3">
            <div className="font-medium">{need.name}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {need.skills.map((skill, skillIndex) => (
                <span key={skillIndex} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                  {skill}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="rounded-md border border-slate-200 p-3">
        <div className="text-sm font-medium">
          Technology:{" "}
          {technology.status === "chosen" ? (
            <span className="text-blue-700">
              chosen by the client ({technology.chosen_technology}), so the Tech Advisor will
              check it
            </span>
          ) : (
            <span className="text-violet-700">open, so the Tech Advisor will suggest options</span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600">{technology.reason}</p>
      </div>
    </section>
  );
}
