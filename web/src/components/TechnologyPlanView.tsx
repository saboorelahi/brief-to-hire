import { Star } from "lucide-react";
import type { TechnologyPlan, TechnologyPlanReview } from "../api/types";
import { ReviewerNotes } from "./ReviewerNotes";

type Props = {
  plan: TechnologyPlan;
  review: TechnologyPlanReview | null;
  /** The Reviewer's failed check that sent the plan back once, if it did. */
  sendBack: TechnologyPlanReview | null;
};

/** The Technology Plan: technology, rough size, roles, and the Focus Role with its reason. */
export function TechnologyPlanView({ plan, review, sendBack }: Props) {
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
          <Star className="size-4" aria-hidden /> Focus Role: {plan.focus_role}
        </div>
        <p className="mt-1 text-sm text-slate-700">{plan.focus_role_reason}</p>
      </div>

      <table className="w-full text-left text-sm">
        <thead className="text-slate-500">
          <tr>
            <th className="py-1 pr-3 font-medium">Role</th>
            <th className="py-1 pr-3 font-medium">People</th>
            <th className="py-1 pr-3 font-medium">Skills</th>
            <th className="py-1 font-medium">Works on</th>
          </tr>
        </thead>
        <tbody>
          {plan.roles.map((role, index) => {
            const isFocus = role.title === plan.focus_role;
            return (
              <tr key={index} className="border-t border-slate-200 align-top">
                <td className={`py-2 pr-3 ${isFocus ? "font-semibold" : ""}`}>
                  {role.title}
                  {isFocus ? " (Focus Role)" : ""}
                </td>
                <td className="py-2 pr-3">{role.count}</td>
                <td className="py-2 pr-3 text-slate-700">{role.skills.join(", ")}</td>
                <td className="py-2 text-slate-700">{role.covers_needs.join(", ")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ReviewerNotes work="the Technology Plan" review={review} sendBack={sendBack} />

      <p className="text-xs text-slate-500">
        This Run staffs the Focus Role. The other roles are listed as still to be staffed.
      </p>
    </section>
  );
}
