import Link from "next/link";
import { closedJobStatuses } from "@/config/items";
import { copy } from "@/config/site";
import type { Item } from "@/types/database";
import { DeadlineBadge } from "../badges";
import { JobStatusSelect } from "../status-select";

type Props = {
  item: Item;
  today: string;
  /** Link that opens this job's details. */
  href: string;
  /** Owner names, shown when the workspace is shared. */
  owner?: string | null;
};

/** One job: role, company, status pill, apply-by and follow-up dates. */
export function JobCard({ item, today, href, owner }: Props) {
  const sub = [item.company, item.location].filter(Boolean).join(" · ") || item.site_name;
  return (
    <article className="card job-card">
      <div className="job-card-main">
        <Link href={href} className="item-title" scroll={false}>
          {item.title || item.url}
        </Link>
        {sub && <p className="item-meta">{sub}</p>}
        <div className="badge-row">
          {item.deadline && item.job_status === "to_apply" && (
            <DeadlineBadge date={item.deadline} today={today} action={copy.agendaReasons.apply_by} />
          )}
          {item.next_step_on && !closedJobStatuses.includes(item.job_status) && <DeadlineBadge date={item.next_step_on} today={today} action={copy.agendaReasons.follow_up} />}
          {owner && <span className="badge badge-owner">{owner}</span>}
        </div>
      </div>
      <JobStatusSelect key={item.job_status} id={item.id} status={item.job_status} />
    </article>
  );
}
