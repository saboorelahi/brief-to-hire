import { FileText, ShieldAlert, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, getSampleBriefs } from "../api/client";
import { BRIEF_MAX_CHARS, type SampleBrief } from "../api/types";

type Props = {
  onSubmit: (briefText: string) => void;
};

export function BriefForm({ onSubmit }: Props) {
  const [text, setText] = useState("");
  const [samples, setSamples] = useState<SampleBrief[]>([]);
  const [samplesError, setSamplesError] = useState<string | null>(null);

  useEffect(() => {
    getSampleBriefs()
      .then(setSamples)
      .catch((error: unknown) =>
        setSamplesError(error instanceof ApiError ? error.message : "Couldn't load the samples."),
      );
  }, []);

  // Only the technology-open sample is offered until the technology-chosen path exists.
  const visibleSamples = samples.filter((sample) => sample.technology === "open");
  const trimmed = text.trim();

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Share the Brief</h2>
        <p className="text-sm text-slate-600">
          Describe the client's project: what it should do, who uses it, and any technology the
          client has already chosen.
        </p>
      </div>

      <p className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        Use made-up details only. Don't share real client names, company data or personal
        information.
      </p>

      {visibleSamples.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {visibleSamples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSubmit(sample.text)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
            >
              <Sparkles className="size-4" aria-hidden />
              Try a sample: {sample.title}
            </button>
          ))}
        </div>
      )}
      {samplesError && <p className="text-sm text-slate-500">{samplesError}</p>}

      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed) onSubmit(trimmed);
        }}
      >
        <label htmlFor="brief" className="sr-only">
          Brief
        </label>
        <textarea
          id="brief"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          maxLength={BRIEF_MAX_CHARS}
          placeholder="Or type a Brief here…"
          className="w-full rounded-md border border-slate-300 p-3 text-sm focus:border-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!trimmed}
          className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          <FileText className="size-4" aria-hidden />
          Read this Brief
        </button>
      </form>
    </section>
  );
}
