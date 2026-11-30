import Link from "next/link";
import { copy } from "@/config/site";
import type { Item } from "@/types/database";
import { DeadlineBadge } from "../badges";
import { ResourceStatusSelect } from "../status-select";
import { SiteMark } from "./site-mark";

type Props = { item: Item; today: string; href: string; boardName?: string | null };

/** One resource: site, title, optional date, and a status pill. */
export function ResourceCard({ item, today, href, boardName }: Props) {
  return (
    <article className={`card resource-card ${item.resource_status === "done" ? "resource-done" : ""}`}>
      <SiteMark site={item.site_name ?? item.url} />
      <div className="resource-card-main">
        <Link href={href} className="item-title" scroll={false}>
          {item.title || item.url}
        </Link>
        <p className="item-meta">
          <span>{item.site_name}</span>
          {boardName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{boardName}</span>
            </>
          )}
        </p>
        {item.deadline && item.resource_status !== "done" && (
          <div className="badge-row">
            <DeadlineBadge date={item.deadline} today={today} action={copy.agendaReasons.due} />
          </div>
        )}
      </div>
      <ResourceStatusSelect key={item.resource_status} id={item.id} status={item.resource_status} />
    </article>
  );
}
