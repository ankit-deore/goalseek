import type { Metadata } from "next";
import { copy, site } from "@/config/site";
import { routes } from "@/config/routes";
import { BoardTile } from "@/components/resources/board-tile";
import { CreateBoardForm } from "@/components/resources/board-forms";
import { listBoardSummaries } from "@/lib/data/boards";
import { getCurrentWorkspace } from "@/lib/data/workspaces";

export const metadata: Metadata = { title: `${copy.resources.heading} · ${site.name}` };

export default async function ResourcesPage() {
  const { supabase, current } = await getCurrentWorkspace();
  if (!current) return <p className="muted">{copy.common.error}</p>;
  const { boards, unfiled } = await listBoardSummaries(supabase, current.id);

  return (
    <div className="stack">
      <div className="page-header">
        <h1 className="page-title">{copy.resources.heading}</h1>
        <p className="muted">{copy.resources.sub}</p>
      </div>
      <div className="board-grid">
        {boards.map((b) => (
          <BoardTile key={b.id} href={routes.board(b.id)} name={b.name} open={b.open} total={b.total} />
        ))}
        {unfiled.total > 0 && (
          <BoardTile href={routes.unfiled} name={copy.resources.unfiled} open={unfiled.open} total={unfiled.total} muted />
        )}
      </div>
      <section className="stack-sm">
        <h2 className="subsection-title">{copy.resources.newBoard}</h2>
        <CreateBoardForm />
      </section>
    </div>
  );
}
