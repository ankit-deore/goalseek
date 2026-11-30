import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { RESOURCE_STATUSES, resourceStatusLabels, type ResourceStatus } from "@/config/items";
import { copy, site } from "@/config/site";
import { routes, withParams } from "@/config/routes";
import { ItemPanel } from "@/components/items/item-panel";
import { BoardSettings } from "@/components/resources/board-forms";
import { ResourceCard } from "@/components/resources/resource-card";
import { getBoard } from "@/lib/data/boards";
import { listResources } from "@/lib/data/items";
import { getMyProfile } from "@/lib/data/profile";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { todayIn } from "@/lib/format";

export const metadata: Metadata = { title: `${copy.resources.heading} · ${site.name}` };

const UNFILED = "unfiled";
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** One board's resources, or (at /resources/unfiled) the ones on no board. */
export default async function BoardPage({ params, searchParams }: PageProps<"/resources/[boardId]">) {
  const [{ boardId }, query] = await Promise.all([params, searchParams]);
  const unfiled = boardId === UNFILED;
  if (!unfiled && !z.uuid().safeParse(boardId).success) notFound();

  const [{ supabase, current }, profile] = await Promise.all([getCurrentWorkspace(), getMyProfile()]);
  if (!current) return <p className="muted">{copy.common.error}</p>;
  const board = unfiled ? null : await getBoard(supabase, boardId);
  if (!unfiled && (!board || board.workspace_id !== current.id)) notFound();

  const rawStatus = one(query.status);
  const status = (RESOURCE_STATUSES as readonly string[]).includes(rawStatus ?? "") ? (rawStatus as ResourceStatus) : undefined;
  const openId = one(query.open);
  const base = unfiled ? routes.unfiled : routes.board(boardId);
  const here = (over: Record<string, string | null | undefined>) => withParams(base, { status, ...over });

  const items = await listResources(supabase, current.id, { boardId: board?.id ?? null, status });
  const today = todayIn(profile.timezone);

  return (
    <div className={`stack ${openId ? "has-panel" : ""}`}>
      <Link href={routes.resources} className="back-link">
        ← {copy.resources.back}
      </Link>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">{board?.name ?? copy.resources.unfiled}</h1>
          {unfiled && <p className="muted">{copy.resources.unfiledSub}</p>}
        </div>
        {board && <BoardSettings key={board.name} id={board.id} name={board.name} />}
      </div>

      <div className="chip-row">
        <Link href={here({ status: null })} className={`chip ${!status ? "chip-active" : ""}`}>
          {copy.resources.allStatuses}
        </Link>
        {RESOURCE_STATUSES.map((s) => (
          <Link key={s} href={here({ status: s })} className={`chip ${status === s ? "chip-active" : ""}`}>
            {resourceStatusLabels[s]}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="empty">{copy.resources.empty}</p>
      ) : (
        <div className="item-list">
          {items.map((item) => (
            <ResourceCard key={item.id} item={item} today={today} href={here({ open: item.id })} />
          ))}
        </div>
      )}

      {openId && (
        <Suspense fallback={null}>
          <ItemPanel id={openId} closeHref={here({})} />
        </Suspense>
      )}
    </div>
  );
}
