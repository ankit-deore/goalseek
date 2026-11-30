import { closedJobStatuses, reminderRules } from "@/config/items";
import { daysBetween } from "@/lib/format";
import type { Item } from "@/types/database";

/** Why a link is on the agenda. */
export type AgendaReason = "apply_by" | "follow_up" | "due";

export type AgendaEntry = { item: Item; date: string; reason: AgendaReason };

/** Every date on a link that still needs action. */
export function agendaDates(item: Item): { date: string; reason: AgendaReason }[] {
  const out: { date: string; reason: AgendaReason }[] = [];
  if (item.kind === "job") {
    if (item.deadline && item.job_status === "to_apply") out.push({ date: item.deadline, reason: "apply_by" });
    if (item.next_step_on && !closedJobStatuses.includes(item.job_status)) {
      out.push({ date: item.next_step_on, reason: "follow_up" });
    }
  }
  if (item.kind === "resource" && item.deadline && item.resource_status !== "done") {
    out.push({ date: item.deadline, reason: "due" });
  }
  return out;
}

/**
 * Apply-by deadlines, follow-ups and resource due dates from today up to
 * `windowDays` ahead, plus recent overdue ones, soonest first. Used by the
 * Today page and the daily email so both always agree.
 */
export function buildAgenda(items: Item[], today: string, windowDays: number): AgendaEntry[] {
  return items
    .flatMap((item) => agendaDates(item).map((d) => ({ item, ...d })))
    .filter(({ date }) => {
      const days = daysBetween(today, date);
      return days >= -reminderRules.overdueGraceDays && days <= windowDays;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.reason.localeCompare(b.reason));
}
