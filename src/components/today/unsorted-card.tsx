import Link from "next/link";
import { timeAgo } from "@/lib/format";
import type { Item } from "@/types/database";
import { SortButtons } from "../items/sort-buttons";
import { SiteMark } from "../resources/site-mark";

/** A link waiting to be sorted, with one-tap Job / Resource / Both. */
export function UnsortedCard({ item, href }: { item: Item; href: string }) {
  return (
    <article className="card unsorted-card">
      <div className="unsorted-card-main">
        <SiteMark site={item.site_name ?? item.url} />
        <div className="resource-card-main">
          <Link href={href} className="item-title" scroll={false}>
            {item.title || item.url}
          </Link>
          <p className="item-meta">
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="item-source">
              {item.site_name}
            </a>
            <span aria-hidden="true">·</span>
            <span>{timeAgo(item.created_at)}</span>
          </p>
        </div>
      </div>
      <SortButtons id={item.id} />
    </article>
  );
}
