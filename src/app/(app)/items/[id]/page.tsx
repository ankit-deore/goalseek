import Link from "next/link";
import { notFound } from "next/navigation";
import { copy } from "@/config/site";
import { routes } from "@/config/routes";
import { ItemDetail } from "@/components/items/item-detail";
import { loadItemDetail } from "@/components/items/load-detail";

/** Full page for one link. Email reminders and the share target link here. */
export default async function ItemPage({ params }: PageProps<"/items/[id]">) {
  const { id } = await params;
  const data = await loadItemDetail(id);
  if (!data) notFound();

  const { item } = data;
  const back =
    item.kind === "job"
      ? routes.jobs
      : item.kind === "resource"
        ? item.board_id
          ? routes.board(item.board_id)
          : routes.unfiled
        : routes.today;

  return (
    <div className="stack page-narrow">
      <Link href={back} className="back-link">
        ← {copy.item.back}
      </Link>
      <div className="card">
        <ItemDetail {...data} />
      </div>
    </div>
  );
}
