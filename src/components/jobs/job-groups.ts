import { closedJobStatuses, jobStatusLabels, openJobStatuses } from "@/config/items";
import { copy } from "@/config/site";
import type { Item } from "@/types/database";

export type JobGroup = { key: string; label: string; items: Item[]; closed: boolean };

/** Jobs split into one group per open status, plus one "Closed" group. */
export function groupJobs(items: Item[]): JobGroup[] {
  const groups: JobGroup[] = openJobStatuses.map((s) => ({
    key: s,
    label: jobStatusLabels[s],
    items: items.filter((i) => i.job_status === s),
    closed: false,
  }));
  groups.push({
    key: "closed",
    label: copy.jobs.closed,
    items: items.filter((i) => closedJobStatuses.includes(i.job_status)),
    closed: true,
  });
  return groups;
}
