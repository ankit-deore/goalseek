import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { closedJobStatuses, jobStatusLabels, openJobStatuses, type JobStatus } from "@/config/items";
import { copy, site } from "@/config/site";
import { routes, withParams } from "@/config/routes";
import { ItemPanel } from "@/components/items/item-panel";
import { JobBoard, JobList, JobTable, TABLE_SORTS, type TableSort } from "@/components/jobs/job-views";
import { JobsViewToggle } from "@/components/jobs/view-toggle";
import { listJobs } from "@/lib/data/items";
import { getMyProfile } from "@/lib/data/profile";
import { getCurrentWorkspace, peopleMap } from "@/lib/data/workspaces";
import { todayIn } from "@/lib/format";
import { JOBS_VIEW_COOKIE, resolveJobsView } from "@/lib/jobs-view";

export const metadata: Metadata = { title: `${copy.jobs.heading} · ${site.name}` };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Status filter chips: each open status, plus Closed for the three finished ones. */
const statusFilters: { key: string; label: string; statuses: JobStatus[] }[] = [
  ...openJobStatuses.map((s) => ({ key: s, label: jobStatusLabels[s], statuses: [s] })),
  { key: "closed", label: copy.jobs.closed, statuses: closedJobStatuses },
];

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const params = await searchParams;
  const [{ user, supabase, current, workspaces }, profile, cookieStore] = await Promise.all([
    getCurrentWorkspace(),
    getMyProfile(),
    cookies(),
  ]);
  if (!current) return <p className="muted">{copy.common.error}</p>;

  const view = resolveJobsView(one(params.view), cookieStore.get(JOBS_VIEW_COOKIE)?.value);
  const statusKey = one(params.status);
  const statusFilter = statusFilters.find((f) => f.key === statusKey);
  const mine = one(params.mine) === "1";
  const sortParam = one(params.sort);
  const sort: TableSort = (TABLE_SORTS as readonly string[]).includes(sortParam ?? "") ? (sortParam as TableSort) : "deadline";
  const openId = one(params.open);

  const keep = { status: statusFilter?.key, mine: mine ? "1" : null, sort: sortParam };
  const here = (over: Record<string, string | null | undefined>) => withParams(routes.jobs, { ...keep, ...over });

  const [items, owners] = await Promise.all([
    listJobs(supabase, current.id, { ownerId: mine ? user.id : undefined, statuses: statusFilter?.statuses }),
    peopleMap(supabase, current.id),
  ]);
  const shared = owners.size > 1;
  const viewProps = {
    items,
    today: todayIn(profile.timezone),
    openHref: (id: string) => here({ open: id }),
    owners: shared ? owners : new Map<string, string>(),
  };
  const table = <JobTable {...viewProps} sort={sort} sortHref={(s) => here({ sort: s })} />;

  return (
    <div className={`stack ${openId ? "has-panel" : ""}`}>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">{copy.jobs.heading}</h1>
          <p className="muted">{copy.jobs.sub}</p>
        </div>
        <JobsViewToggle view={view} />
      </div>

      <div className="filters">
        <div className="chip-row chip-row-scroll">
          <Link href={here({ status: null })} className={`chip ${!statusFilter ? "chip-active" : ""}`}>
            {copy.resources.allStatuses}
          </Link>
          {statusFilters.map((f) => (
            <Link key={f.key} href={here({ status: f.key })} className={`chip ${statusFilter?.key === f.key ? "chip-active" : ""}`}>
              {f.label}
            </Link>
          ))}
        </div>
        {(shared || workspaces.length > 1) && (
          <Link href={here({ mine: mine ? null : "1" })} className={`chip ${mine ? "chip-active" : ""}`}>
            {copy.jobs.mine}
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <p className="empty">{copy.jobs.empty}</p>
      ) : view === "list" ? (
        <JobList {...viewProps} />
      ) : view === "board" ? (
        <JobBoard {...viewProps} />
      ) : view === "table" ? (
        table
      ) : (
        <>
          <div className="only-small">
            <JobList {...viewProps} />
          </div>
          <div className="only-large">
            <JobBoard {...viewProps} />
          </div>
        </>
      )}

      {openId && (
        <Suspense fallback={null}>
          <ItemPanel id={openId} closeHref={here({})} />
        </Suspense>
      )}
    </div>
  );
}
