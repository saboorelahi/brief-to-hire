import { CircleCheck, Hand, Star, Undo2, UserPlus } from "lucide-react";
import type { TechnologyPlan, TechnologyPlanReview } from "../api/types";
import { ReviewerNotes } from "./ReviewerNotes";
import { Badge, Button, StageCard } from "./ui";

type Props = {
  plan: TechnologyPlan;
  review: TechnologyPlanReview | null;
  /** The Reviewer's failed check that sent the plan back once, if it did. */
  sendBack: TechnologyPlanReview | null;
  /** Human Gate: the role the user chose to staff (the Focus Role), once chosen. */
  chosenRole: string | null;
  canChooseRole: boolean;
  onChooseRole: (title: string) => void;
  canChangeTechnology?: boolean;
  onChangeTechnology?: () => void;
};

/**
 * The Technology Plan: technology, rough size and roles, with the Tech Advisor's recommended
 * Focus Role and its reason. Once the Reviewer has checked it, it is also a Human Gate: the
 * user picks the role to staff.
 */
export function TechnologyPlanView({
  plan,
  review,
  sendBack,
  chosenRole,
  canChooseRole,
  onChooseRole,
  canChangeTechnology = false,
  onChangeTechnology,
}: Props) {
  const recommended = plan.focus_role;
  const completed = chosenRole !== null;

  return (
    <StageCard
      id="stage-tech-plan"
      title="Technology Plan"
      subtitle={
        <span className="tabular-nums">
          {plan.technology} · {plan.duration}, {plan.team_size}{" "}
          {plan.team_size === 1 ? "person" : "people"}
        </span>
      }
      badge={!completed && canChooseRole ? <Badge tone="gate">Human Gate</Badge> : undefined}
      headerAction={
        canChangeTechnology && onChangeTechnology ? (
          <Button variant="secondary" size="sm" onClick={onChangeTechnology}>
            <Undo2 className="size-3.5" aria-hidden />
            Change technology
          </Button>
        ) : undefined
      }
      state={completed ? "completed" : canChooseRole ? "gate" : "active"}
      receipt={
        chosenRole
          ? `${plan.technology} · Focus Role: ${chosenRole}`
          : undefined
      }
    >
      {!completed && canChooseRole && (
        <div className="rounded-lg border border-gate-border bg-gate-subtle p-4 text-gate">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Hand className="size-4 shrink-0" aria-hidden />
            <span>Your decision: pick one role to hire for first</span>
          </div>
          <div className="mt-1.5 max-w-[68ch] space-y-1.5 text-sm leading-relaxed text-gate/90">
            <p>
              This project needs {plan.roles.length}{" "}
              {plan.roles.length === 1 ? "role" : "different roles"}, each a person with a
              specific skill set. This Run staffs one of them, called the{" "}
              <span className="font-semibold">Focus Role</span>.
            </p>
            <p>
              Choose it with <span className="font-semibold">Staff this role</span> in the list
              below. We suggest the one marked Recommended, but any role works. Next, we search
              your internal Bench for a person with that role's skills, and look for outside
              candidates if nobody fits. Choosing also locks in {plan.technology}.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-petrol-border bg-petrol-subtle p-4 text-petrol">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Star className="size-4 shrink-0" aria-hidden />
          <span>Recommended Focus Role: {recommended}</span>
        </div>
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-petrol/90">
          {plan.focus_role_reason}
        </p>
      </div>

      {/* Desktop semantic table */}
      <div className="hidden overflow-x-auto rounded-lg border border-hairline md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Roles proposed in the Technology Plan and action to select the Focus Role to staff
          </caption>
          <thead className="border-b border-hairline bg-canvas text-xs font-semibold uppercase tracking-[0.04em] text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Role
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                People
              </th>
              <th scope="col" className="px-3 py-2.5">
                Skills
              </th>
              <th scope="col" className="px-3 py-2.5">
                Works on
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                <span className="sr-only">Staff</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline bg-paper">
            {plan.roles.map((role) => {
              const isChosen = role.title === chosenRole;
              const isRecommended = role.title === recommended;
              return (
                <tr
                  key={role.title}
                  className={`align-top transition-colors ${
                    isChosen
                      ? "bg-petrol-subtle/35"
                      : chosenRole
                        ? "bg-canvas/70"
                        : "hover:bg-canvas/60"
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={isChosen ? "font-semibold text-ink" : "font-medium text-ink"}>
                        {role.title}
                      </span>
                      {isRecommended && <Badge tone="petrol">Recommended</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-ink-secondary">
                    {role.count}
                  </td>
                  <td className="px-3 py-3 text-ink-secondary">{role.skills.join(", ")}</td>
                  <td className="px-3 py-3 text-ink-secondary">{role.covers_needs.join(", ")}</td>
                  <td className="px-4 py-3 text-right">
                    {isChosen ? (
                      <Badge tone="emerald">
                        <CircleCheck className="size-3.5" aria-hidden />
                        Staffing this role
                      </Badge>
                    ) : (
                      chosenRole === null && (
                        <Button
                          variant={isRecommended ? "primary" : "secondary"}
                          size="sm"
                          onClick={() => onChooseRole(role.title)}
                          disabled={!canChooseRole}
                          aria-label={`Staff ${role.title}`}
                          className="whitespace-nowrap"
                        >
                          <UserPlus className="size-3.5" aria-hidden />
                          Staff this role
                        </Button>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked role cards (zero horizontal overflow at 390px) */}
      <ul className="space-y-3 md:hidden">
        {plan.roles.map((role) => {
          const isChosen = role.title === chosenRole;
          const isRecommended = role.title === recommended;
          return (
            <li
              key={role.title}
              className={`space-y-2.5 rounded-lg border p-4 text-sm ${
                isChosen
                  ? "border-petrol bg-petrol-subtle/35"
                  : chosenRole
                    ? "border-hairline bg-canvas"
                    : "border-hairline bg-paper"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-semibold text-ink">{role.title}</h3>
                  {isRecommended && <Badge tone="petrol">Recommended</Badge>}
                </div>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {role.count} {role.count === 1 ? "person" : "people"}
                </span>
              </div>
              <div className="text-xs leading-relaxed text-ink-secondary">
                <span className="font-semibold text-ink">Skills: </span>
                {role.skills.join(", ")}
              </div>
              <div className="text-xs leading-relaxed text-ink-secondary">
                <span className="font-semibold text-ink">Works on: </span>
                {role.covers_needs.join(", ")}
              </div>
              {isChosen ? (
                <div className="pt-1">
                  <Badge tone="emerald">
                    <CircleCheck className="size-3.5" aria-hidden />
                    Staffing this role
                  </Badge>
                </div>
              ) : (
                chosenRole === null && (
                  <div className="pt-1">
                    <Button
                      variant={isRecommended ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => onChooseRole(role.title)}
                      disabled={!canChooseRole}
                      aria-label={`Staff ${role.title}`}
                      className="w-full"
                    >
                      <UserPlus className="size-3.5" aria-hidden />
                      Staff this role
                    </Button>
                  </div>
                )
              )}
            </li>
          );
        })}
      </ul>

      <ReviewerNotes work="the Technology Plan" review={review} sendBack={sendBack} />

      {chosenRole && (
        <p className="text-xs leading-relaxed text-ink-muted">
          This Run staffs {chosenRole} (the Focus Role). The other roles are listed as still to be
          staffed.
        </p>
      )}
    </StageCard>
  );
}
