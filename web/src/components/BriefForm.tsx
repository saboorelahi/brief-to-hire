import { ArrowRight, Check, Code2, Compass, FileText, Play, RotateCcw, ShieldAlert } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { BRIEF_MAX_CHARS, type SampleBrief } from "../api/types";
import { Badge, type BadgeTone, Button, StageCard } from "./ui";

/** Calm inline notice bar (icon + text, borderless tonal fill or light governance ring). */
function NoticeBar({
  tone = "neutral",
  icon,
  className = "",
  children,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-rail/65 text-ink-secondary",
    petrol: "bg-petrol-subtle/80 text-petrol",
    gate: "bg-gate-subtle/85 text-gate ring-1 ring-gate-border/45",
    emerald: "bg-emerald-subtle/80 text-emerald",
    crimson: "bg-crimson-subtle text-crimson ring-1 ring-crimson-border/60",
  };
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm leading-relaxed ${tones[tone]} ${className}`}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

type Props = {
  samples: SampleBrief[];
  loadingSamples: boolean;
  samplesError: string | null;
  onReloadSamples: () => void;
  initialText?: string;
  initialSampleId?: string | null;
  /** Told whether the editor holds text the user typed, so leaving can ask before losing it. */
  onTypedBriefChange?: (hasTypedBrief: boolean) => void;
  onSubmit: (briefText: string) => void;
};

function sampleBadge(sample: SampleBrief): string {
  const start =
    sample.brief_kind === "technical"
      ? "Technical details only"
      : sample.technology === "chosen"
        ? "Technology chosen"
        : "Technology open";
  return `${start} · ${sample.staffing_path === "bench" ? "Bench path" : "Hiring path"}`;
}

function cleanSampleTitle(title: string): string {
  return title.replace(/\s*\((technology (open|chosen)|technical details only)\)\s*$/i, "");
}

export function BriefForm({
  samples,
  loadingSamples,
  samplesError,
  onReloadSamples,
  initialText = "",
  initialSampleId = null,
  onTypedBriefChange,
  onSubmit,
}: Props) {
  const [text, setText] = useState(initialText);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(initialSampleId);

  useEffect(() => {
    setText(initialText);
    setSelectedSampleId(initialSampleId);
  }, [initialText, initialSampleId]);

  const trimmed = text.trim();

  // An untouched sample isn't the user's work; anything they typed or edited is.
  const hasTypedBrief = trimmed !== "" && selectedSampleId === null;
  useEffect(() => {
    onTypedBriefChange?.(hasTypedBrief);
  }, [hasTypedBrief, onTypedBriefChange]);
  const nearLimit = text.length > BRIEF_MAX_CHARS * 0.8;

  function loadSampleIntoEditor(sample: SampleBrief) {
    setText(sample.text);
    setSelectedSampleId(sample.id);
  }

  return (
    <StageCard
      id="stage-brief"
      title="Share the Brief"
      subtitle="Load a sample Brief to inspect how it works, or paste your own made-up Brief — starting from product details or technical details only."
      state="active"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Start from a sample Brief</h3>
          <span className="text-xs text-ink-muted">
            Click a sample to read and edit it, or launch it directly.
          </span>
        </div>

        {loadingSamples ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
            <div className="h-[92px] animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />
            <div className="h-[92px] animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />
            <div className="h-[92px] animate-pulse rounded-xl bg-canvas motion-reduce:animate-none" />
          </div>
        ) : samples.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {samples.map((sample) => {
              const selected = selectedSampleId === sample.id;
              return (
                <div
                  key={sample.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl p-4 transition-[background-color,box-shadow] duration-150 ${
                    selected
                      ? "bg-petrol-subtle/60 ring-1 ring-petrol/45"
                      : "bg-canvas hover:bg-rail/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadSampleIntoEditor(sample)}
                    aria-pressed={selected}
                    className="space-y-2 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {cleanSampleTitle(sample.title)}
                      </span>
                      {selected && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-petrol">
                          <Check className="size-3.5" aria-hidden />
                          Loaded
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={sample.staffing_path === "bench" ? "emerald" : "petrol"}>
                        {sampleBadge(sample)}
                      </Badge>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-hairline-subtle pt-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => loadSampleIntoEditor(sample)}
                      className="font-medium text-ink-secondary transition-colors hover:text-ink"
                    >
                      {selected ? "Loaded below" : "Preview in editor"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSubmit(sample.text)}
                      className="inline-flex items-center gap-1 font-semibold text-petrol transition-colors hover:text-petrol-hover"
                    >
                      <Play className="size-3 fill-current" aria-hidden />
                      Run now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {samplesError && (
          <div role="status" className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
            <span>{samplesError}</span>
            <button
              type="button"
              onClick={onReloadSamples}
              className="font-medium text-petrol underline hover:text-petrol-hover"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      <form
        className="space-y-3.5 border-t border-hairline-subtle pt-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed) onSubmit(trimmed);
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="brief" className="text-sm font-semibold text-ink">
            Your Brief
          </label>
          <div className="flex items-center gap-3">
            {text.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setText("");
                  setSelectedSampleId(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <RotateCcw className="size-3" aria-hidden />
                Clear
              </button>
            )}
            {nearLimit && (
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                {text.length.toLocaleString()} / {BRIEF_MAX_CHARS.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl bg-canvas px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Compass className="size-3.5 shrink-0 text-petrol" aria-hidden />
              <span>Start from product details</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Describe what needs to be built, who will use it, and any timeline — leave technology
              open or name it.
            </p>
          </div>
          <div className="rounded-xl bg-canvas px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Code2 className="size-3.5 shrink-0 text-petrol" aria-hidden />
              <span>Start from technical details only</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Paste a technical role posting, required skills, or chosen technologies directly — no
              product details needed.
            </p>
          </div>
        </div>

        <textarea
          id="brief"
          required
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (selectedSampleId) setSelectedSampleId(null);
          }}
          rows={8}
          maxLength={BRIEF_MAX_CHARS}
          placeholder="Paste product details (what needs to be built, who will use it, timeline) or technical details only (a role posting, required skills, and chosen technologies)…"
          className="w-full rounded-xl border border-control-border/90 bg-paper p-4 text-sm leading-relaxed text-ink placeholder:text-ink-muted/80 transition-colors focus:border-petrol"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={!trimmed}
            className="w-full sm:w-auto"
          >
            <FileText className="size-4" aria-hidden />
            Read this Brief
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <span className="text-xs text-ink-muted">
            Nothing is saved on the server; this Run stays in your browser tab.
          </span>
        </div>

        <NoticeBar tone="neutral" icon={<ShieldAlert className="size-4 text-ink-muted" aria-hidden />}>
          <span className="text-xs text-ink-secondary">
            <strong className="font-semibold text-ink">Demo data only:</strong> use made-up product
            or technical details and avoid real client names, company data, or personal information.
          </span>
        </NoticeBar>
      </form>
    </StageCard>
  );
}

