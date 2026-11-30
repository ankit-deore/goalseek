import type { JobView } from "@/config/items";
import { JOB_VIEWS } from "@/config/items";

/** Cookie that remembers the Jobs view per device (each browser has its own). */
export const JOBS_VIEW_COOKIE = "gs_jobs_view";

/**
 * The Jobs view to show. A `?view=` link wins, then the remembered choice.
 * `null` means "nothing chosen yet": the page then shows List on phones and
 * Board on tablets in landscape and laptops, picked by CSS.
 */
export function resolveJobsView(param: unknown, remembered: string | undefined): JobView | null {
  const isView = (v: unknown): v is JobView => typeof v === "string" && (JOB_VIEWS as readonly string[]).includes(v);
  if (isView(param)) return param;
  if (isView(remembered)) return remembered;
  return null;
}
