import { ChevronDown, CircleCheck } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";

/** Product logo mark. */
export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <img
      src="/brief-to-hire-app-icon-obsidian.png"
      alt=""
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    />
  );
}

/** Scroll an element into view while respecting prefers-reduced-motion. */
export function scrollToElement(element: HTMLElement | null, block: ScrollLogicalPosition = "start") {
  if (!element) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block });
}

export type ButtonVariant = "primary" | "accent" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-obsidian text-paper border border-obsidian shadow-[0_1px_2px_rgba(15,26,43,0.14)] hover:bg-obsidian-hover active:translate-y-px disabled:border-hairline disabled:bg-rail disabled:text-ink-muted disabled:shadow-none disabled:opacity-100 disabled:translate-y-0",
  accent:
    "bg-petrol text-paper border border-petrol shadow-[0_1px_2px_rgba(15,92,102,0.18)] hover:bg-petrol-hover active:translate-y-px disabled:border-hairline disabled:bg-rail disabled:text-ink-muted disabled:shadow-none disabled:opacity-100 disabled:translate-y-0",
  secondary:
    "bg-paper text-ink border border-hairline shadow-[0_1px_2px_rgba(15,26,43,0.04)] hover:border-control-border hover:bg-canvas active:bg-rail active:translate-y-px disabled:translate-y-0",
  quiet:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-rail/80 hover:text-ink",
  danger:
    "bg-paper text-crimson border border-crimson-border hover:bg-crimson-subtle active:translate-y-px disabled:translate-y-0",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  lg: "min-h-11 px-5 py-2.5 text-sm",
  md: "min-h-11 sm:min-h-10 px-4 py-2 text-sm",
  sm: "min-h-10 sm:min-h-8 px-3 py-1.5 text-sm",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-150 motion-reduce:transition-none disabled:opacity-45 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    />
  );
}

export type BadgeTone = "neutral" | "petrol" | "gate" | "emerald" | "crimson";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-rail/90 text-ink-secondary border-hairline",
  petrol: "bg-petrol-subtle text-petrol border-petrol-border/80",
  gate: "bg-gate-subtle text-gate border-gate-border/80",
  emerald: "bg-emerald-subtle text-emerald border-emerald-border/80",
  crimson: "bg-crimson-subtle text-crimson border-crimson-border/80",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-tight ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export type StageState = "active" | "gate" | "completed";

/**
 * A request from outside to open or close finished stages: the stepper opens one step's
 * stages, and Expand all / Collapse all opens or closes every one. Each request is a new
 * object, so repeating the same request applies it again.
 */
export type StageRequest = { open: boolean; stageIds: string[] | "all" };

const StageRequestContext = createContext<StageRequest | null>(null);
export const StageRequestProvider = StageRequestContext.Provider;

type StageCardProps = {
  id?: string;
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  headerAction?: ReactNode;
  state: StageState;
  /** Concise one-line summary shown when a completed stage auto-collapses into a receipt. */
  receipt?: ReactNode;
  children: ReactNode;
};

/**
 * Unified stage container:
 * - "gate": active Human Gate awaiting user decision (warm ochre perimeter + subtle header tint)
 * - "active": elevated paper sheet on mineral canvas (shadow-declared elevation, no ghost borders)
 * - "completed": auto-collapses into a crisp, borderless tonal Decision Receipt (zero opacity dimming)
 */
export function StageCard({
  id,
  title,
  subtitle,
  badge,
  headerAction,
  state,
  receipt,
  children,
}: StageCardProps) {
  const collapsible = state === "completed" && receipt !== undefined;
  const [expanded, setExpanded] = useState(!collapsible);

  // Auto-collapse when a stage transitions into "completed"; re-expand if it becomes active again
  // (e.g. Change technology or Interview another Candidate).
  useEffect(() => {
    setExpanded(!collapsible);
  }, [collapsible]);

  const request = useContext(StageRequestContext);
  useEffect(() => {
    if (!request || !collapsible) return;
    if (request.stageIds === "all" || (id !== undefined && request.stageIds.includes(id))) {
      setExpanded(request.open);
    }
    // Only a new request applies: a stage that finishes later collapses as usual (effect above).
  }, [request]);

  if (collapsible && !expanded) {
    return (
      <section
        id={id}
        className="scroll-mt-32 overflow-hidden rounded-xl bg-rail/70 transition-colors duration-150 hover:bg-rail"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <button
            type="button"
            aria-expanded={false}
            onClick={() => setExpanded(true)}
            className="flex min-w-0 flex-1 basis-56 items-center gap-3 text-left"
          >
            <CircleCheck className="size-4 shrink-0 text-emerald" aria-hidden />
            <span className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold leading-snug text-ink">{title}</h2>
              <span className="mt-0.5 block truncate text-xs text-ink-muted">{receipt}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ink-muted">
              Details
              <ChevronDown className="size-3.5" aria-hidden />
            </span>
          </button>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      </section>
    );
  }

  const isGate = state === "gate";
  const containerClass = isGate
    ? "border border-gate-border bg-paper shadow-[0_8px_24px_-16px_rgba(138,79,6,0.16)]"
    : "surface-card";

  return (
    <section
      id={id}
      className={`animate-stage-enter scroll-mt-32 overflow-hidden rounded-2xl ${containerClass}`}
    >
      <div
        className={`flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4 sm:px-6 sm:py-5 ${
          isGate
            ? "border-gate-border/35 bg-gate-subtle/50"
            : "border-hairline-subtle bg-paper"
        }`}
      >
        {/* basis-56: on a phone the title keeps at least 14rem, so a header button wraps onto
            its own line instead of squeezing the title and subtitle into a narrow column. */}
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-2">
            {state === "completed" && (
              <CircleCheck className="size-4 shrink-0 text-emerald" aria-hidden />
            )}
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle && (
            <p
              className={`mt-1.5 max-w-[68ch] text-sm leading-relaxed ${
                isGate ? "text-gate/90" : "text-ink-secondary"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {headerAction}
          {collapsible && (
            <button
              type="button"
              aria-expanded={true}
              onClick={() => setExpanded(false)}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-rail hover:text-ink"
            >
              Collapse
              <ChevronDown className="size-3.5 rotate-180" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}
