import Link from "next/link";
import { setKindAction } from "@/app/actions/items";
import { kindLabels } from "@/config/items";
import { copy } from "@/config/site";
import { routes } from "@/config/routes";
import { timeAgo } from "@/lib/format";
import type { Board, Item } from "@/types/database";
import { DeadlineBadge, JobStatusBadge, KindBadge, ResourceStatusBadge } from "../badges";
import { DeleteItemButton } from "../delete-item-button";
import { Icon } from "../icon";
import { SubmitButton } from "../submit-button";
import { JobForm } from "./job-form";
import { ResourceForm } from "./resource-form";
import { SortButtons } from "./sort-buttons";

export type ItemDetailData = {
  item: Item;
  members: { userId: string; name: string }[];
  boards: Board[];
  /** The same link's copy on the other side, if it was saved as both. */
  twin: Item | null;
  today: string;
};

/** Header, edit form and actions for one link. Used by the side panel and the full page. */
export function ItemDetail({ item, members, boards, twin, today }: ItemDetailData) {
  const addedBy = members.find((m) => m.userId === item.added_by)?.name;
  const memberOptions = members.map((m) => ({ value: m.userId, label: m.name }));
  const boardOptions = boards.map((b) => ({ value: b.id, label: b.name }));
  const formKey = `${item.id}-${item.updated_at}`;

  return (
    <div className="stack item-detail">
      <div className="item-hero">
        <div className="badge-row">
          <KindBadge kind={item.kind} />
          {item.kind === "job" && <JobStatusBadge status={item.job_status} />}
          {item.kind === "resource" && <ResourceStatusBadge status={item.resource_status} />}
          {item.deadline && item.kind !== "unsorted" && <DeadlineBadge date={item.deadline} today={today} />}
        </div>
        <h2 className="detail-title">{item.title || item.url}</h2>
        {item.kind === "job" && item.company && <p className="detail-company">{item.company}</p>}
        {item.description && <p className="muted detail-description">{item.description}</p>}
        <p className="item-meta">
          <span>{item.site_name}</span>
          <span aria-hidden="true">·</span>
          <span>
            {copy.item.addedBy} {addedBy ?? "someone"} {timeAgo(item.created_at)}
          </span>
        </p>
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          {copy.item.open}
          <Icon name="external" />
        </a>
      </div>

      {item.kind === "unsorted" && (
        <div className="stack-sm">
          <p className="field-label">{copy.today.unsorted.label}</p>
          <SortButtons id={item.id} />
        </div>
      )}
      {item.kind === "job" && <JobForm key={formKey} item={item} members={memberOptions} />}
      {item.kind === "resource" && (
        <ResourceForm key={formKey} item={item} members={memberOptions} boards={boardOptions} />
      )}

      <div className="detail-actions">
        {item.kind !== "unsorted" && twin && (
          <Link href={routes.item(twin.id)} className="btn btn-ghost">
            {item.kind === "job" ? copy.item.twinResource : copy.item.twinJob}
          </Link>
        )}
        {item.kind !== "unsorted" && !twin && (
          <form action={setKindAction}>
            <input type="hidden" name="id" value={item.id} />
            <SubmitButton variant="ghost" name="kind" value="both">
              {item.kind === "job" ? copy.item.alsoResource : copy.item.alsoJob}
            </SubmitButton>
          </form>
        )}
        {item.kind !== "unsorted" && (
          <form action={setKindAction}>
            <input type="hidden" name="id" value={item.id} />
            <SubmitButton variant="ghost" name="kind" value={item.kind === "job" ? "resource" : "job"}>
              {copy.item.moveTo(kindLabels[item.kind === "job" ? "resource" : "job"])}
            </SubmitButton>
          </form>
        )}
        <DeleteItemButton id={item.id} />
      </div>
    </div>
  );
}
