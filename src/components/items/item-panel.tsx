import Link from "next/link";
import { copy } from "@/config/site";
import { Icon } from "../icon";
import { ItemDetail } from "./item-detail";
import { loadItemDetail } from "./load-detail";

/**
 * A link's details next to the list it was opened from. On laptops it is a
 * panel on the right so you keep your place; on phones it fills the screen.
 * Opened with `?open=<id>`; closing goes back to `closeHref`.
 */
export async function ItemPanel({ id, closeHref }: { id: string; closeHref: string }) {
  const data = await loadItemDetail(id);
  if (!data) return null;

  return (
    <aside className="detail-panel" aria-label={data.item.title ?? data.item.url}>
      <div className="detail-panel-bar">
        <Link href={closeHref} className="icon-button" aria-label={copy.item.close} scroll={false}>
          <Icon name="close" />
        </Link>
      </div>
      <ItemDetail {...data} />
    </aside>
  );
}
