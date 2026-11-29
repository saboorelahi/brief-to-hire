import { CircleCheck, Star, UserPlus } from "lucide-react";
import type { TechnologyPlan, TechnologyPlanReview } from "../api/types";
import { ReviewerNotes } from "./ReviewerNotes";

type Props = {
  plan: TechnologyPlan;
  review: TechnologyPlanReview | null;
  /** The Reviewer's failed check that sent the plan back once, if it did. */
  sendBack: TechnologyPlanReview | null;
  /** Human Gate: the role the user chose to staff (the Focus Role), once chosen. */
  chosenRole: string | null;
  canChooseRole: boolean;
  onChooseRole: (title: string) => void;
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
}: Props) {
  const recommended = plan.focus_role;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Technology Plan</h2>
        <p className="text-sm text-slate-600">
          {plan.technology} · {plan.duration}, {plan.team_size}{" "}
          {plan.team_size === 1 ? "person" : "people"}
        </p>
      </div>

      <div className="rounded-md border border-slate-900 bg-slate-50 p-3">
        <div className="flex items-center gap-2 font-medium">
          <Star className="size-4" aria-hidden /> Recommended Focus Role: {recommended}
        </div>
        <p className="mt-1 text-sm text-slate-700">{plan.focus_role_reason}</p>
      </div>

      <table className="w-full text-left text-sm">
        <thead className="text-slate-500">
          <tr>
            <th className="py-1 pr-3 font-medium">Role</th>
            <th className="py-1 pr-3 font-medium">People</th>
            <th className="py-1 pr-3 font-medium">Skills</th>
            <th className="py-1 pr-3 font-medium">Works on</th>
            <th className="py-1 font-medium">
              <span className="sr-only">Staff</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {plan.roles.map((role, index) => {
            const isChosen = role.title === chosenRole;
            const isRecommended = role.title === recommended;
            return (
              <tr
                key={index}
                className={`border-t border-slate-200 align-top ${
                  chosenRole && !isChosen ? "text-slate-500" : ""
                }`}
              >
                <td className={`py-2 pr-3 ${isChosen ? "font-semibold" : ""}`}>
                  {role.title}
                  {isRecommended && (
                    <span className="ml-1 rounded bg-slate-900 px-1.5 py-0.5 text-xs font-medium text-white">
                      Recommended
                    </span>
                  )}
                </td>
                <td className="py-2 pr-3">{role.count}</td>
                <td className="py-2 pr-3 text-slate-700">{role.skills.join(", ")}</td>
                <td className="py-2 pr-3 text-slate-700">{role.covers_needs.join(", ")}</td>
                <td className="py-2 text-right">
                  {isChosen ? (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-slate-900">
                      <CircleCheck className="size-4" aria-hidden /> Staffing this role
                    </span>
                  ) : (
                    chosenRole === null && (
                      <button
                        type="button"
                        onClick={() => onChooseRole(role.title)}
                        disabled={!canChooseRole}
                        aria-label={`Staff ${role.title}`}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium disabled:opacity-40 ${
                          isRecommended
                            ? "bg-slate-900 text-white hover:bg-slate-700"
                            : "border border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <UserPlus className="size-3.5" aria-hidden /> Staff this role
                      </button>
                    )
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <ReviewerNotes work="the Technology Plan" review={review} sendBack={sendBack} />

      <p className="text-xs text-slate-500">
        {chosenRole
          ? `This Run staffs ${chosenRole} (the Focus Role). The other roles are listed as still to be staffed.`
          : "Pick the role to staff: the Bench, the Candidates and the Interview are all for that role. The Tech Advisor's recommendation is marked."}
      </p>
    </section>
  );
}
