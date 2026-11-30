import Link from "next/link";
import { jobStatusLabels } from "@/config/items";
import { copy } from "@/config/site";
import { daysBetween } from "@/lib/format";
import type { Item } from "@/types/database";
import { JobStatusSelect } from "../status-select";
import { JobCard } from "./job-card";
import { groupJobs } from "./job-groups";

export type JobViewProps = {
  items: Item[];
  today: string;
  openHref: (id: string) => string;
  owners: Map<string, string>;
};

const ownerOf = (item: Item, owners: Map<string, string>) => (item.owner_id ? owners.get(item.owner_id) : null);

/** Phone default: one column, grouped by status, closed jobs folded away. */
export function JobList({ items, today, openHref, owners }: JobViewProps) {
  return (
    <div className="stack">
      {groupJobs(items).map((group) => {
        if (group.items.length === 0) return null;
        const cards = (
          <div className="item-list">
            {group.items.map((item) => (
              <JobCard key={item.id} item={item} today={today} href={openHref(item.id)} owner={ownerOf(item, owners)} />
            ))}
          </div>
        );
        const heading = (
          <>
            {group.label} <span className="count">{group.items.length}</span>
          </>
        );
        return group.closed ? (
          <details key={group.key} className="job-group">
            <summary className="section-title job-group-toggle">{heading}</summary>
            {cards}
          </details>
        ) : (
          <section key={group.key} className="job-group">
            <h2 className="section-title">{heading}</h2>
            {cards}
          </section>
        );
      })}
    </div>
  );
}

/** Laptop default: one column per status. Scrolls sideways on narrow screens. */
export function JobBoard({ items, today, openHref, owners }: JobViewProps) {
  return (
    <div className="job-board">
      {groupJobs(items).map((group) => (
        <section key={group.key} className="job-column" aria-label={group.label}>
          <h2 className="job-column-title">
            {group.label} <span className="count">{group.items.length}</span>
          </h2>
          <div className="job-column-cards">
            {group.items.map((item) => (
              <JobCard key={item.id} item={item} today={today} href={openHref(item.id)} owner={ownerOf(item, owners)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export const TABLE_SORTS = ["deadline", "follow_up", "company", "status", "added"] as const;
export type TableSort = (typeof TABLE_SORTS)[number];

const statusOrder = Object.keys(jobStatusLabels);
const byDate = (a: string | null, b: string | null) => (a ?? "9999").localeCompare(b ?? "9999");

function sortJobs(items: Item[], sort: TableSort): Item[] {
  const sorted = [...items];
  switch (sort) {
    case "deadline":
      return sorted.sort((a, b) => byDate(a.deadline, b.deadline));
    case "follow_up":
      return sorted.sort((a, b) => byDate(a.next_step_on, b.next_step_on));
    case "company":
      return sorted.sort((a, b) => (a.company ?? "~").localeCompare(b.company ?? "~"));
    case "status":
      return sorted.sort((a, b) => statusOrder.indexOf(a.job_status) - statusOrder.indexOf(b.job_status));
    case "added":
      return sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
}

const c = copy.jobs.columns;
const columns: { label: string; sort: TableSort | null }[] = [
  { label: c.role, sort: null },
  { label: c.company, sort: "company" },
  { label: c.status, sort: "status" },
  { label: c.applyBy, sort: "deadline" },
  { label: c.followUp, sort: "follow_up" },
  { label: c.added, sort: "added" },
];

const shortDate = (iso: string | null, today: string) => {
  if (!iso) return copy.jobs.noDate;
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  return daysBetween(today, iso.slice(0, 10)) < 0 ? `${label} (past)` : label;
};

/** For scanning many applications. Click a heading to sort by it. */
export function JobTable({
  items,
  today,
  openHref,
  sort,
  sortHref,
}: JobViewProps & { sort: TableSort; sortHref: (sort: TableSort) => string }) {
  return (
    <div className="table-wrap">
      <table className="job-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.label} scope="col" aria-sort={col.sort === sort ? "ascending" : undefined}>
                {col.sort ? (
                  <Link href={sortHref(col.sort)} className={`th-sort ${col.sort === sort ? "th-sort-active" : ""}`} scroll={false}>
                    {col.label}
                  </Link>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortJobs(items, sort).map((item) => (
            <tr key={item.id}>
              <td className="job-table-role">
                <Link href={openHref(item.id)} className="item-title" scroll={false}>
                  {item.title || item.url}
                </Link>
              </td>
              <td>{item.company ?? copy.jobs.noDate}</td>
              <td>
                <JobStatusSelect key={item.job_status} id={item.id} status={item.job_status} />
              </td>
              <td>{shortDate(item.deadline, today)}</td>
              <td>{shortDate(item.next_step_on, today)}</td>
              <td>{shortDate(item.created_at, today)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

