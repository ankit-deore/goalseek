import Link from "next/link";
import { kindLabels } from "@/config/items";
import { copy } from "@/config/site";
import type { AgendaEntry } from "@/lib/reminders/agenda";
import { DeadlineBadge, KindBadge } from "../badges";

/** Deadlines and follow-ups, soonest first. */
export function AgendaList({
  entries,
  today,
  openHref,
}: {
  entries: AgendaEntry[];
  today: string;
  openHref: (id: string) => string;
}) {
  return (
    <ul className="card agenda-list">
      {entries.map(({ item, date, reason }) => (
        <li key={`${item.id}-${reason}`} className="agenda-row">
          <DeadlineBadge date={date} today={today} action={copy.agendaReasons[reason]} />
          <div className="agenda-main">
            <Link href={openHref(item.id)} className="item-title" scroll={false}>
              {item.title || item.url}
            </Link>
            <p className="item-meta">
              {item.kind === "job" ? item.company ?? item.site_name : item.site_name}
              {reason === "follow_up" && item.next_step ? ` · ${item.next_step}` : ""}
            </p>
          </div>
          <span className="agenda-kind" title={kindLabels[item.kind]}>
            <KindBadge kind={item.kind} />
          </span>
        </li>
      ))}
    </ul>
  );
}
