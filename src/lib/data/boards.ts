import "server-only";
import type { BoardKey } from "@/config/items";
import type { Board } from "@/types/database";
import type { DbClient } from "./types";

export type BoardSummary = Board & { total: number; open: number };

export async function listBoards(supabase: DbClient, workspaceId: string): Promise<Board[]> {
  const { data, error } = await supabase
    .from("boards")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Boards with how many resources each holds, and how many are not done.
 * `unfiled` counts resources that are on no board.
 */
export async function listBoardSummaries(
  supabase: DbClient,
  workspaceId: string,
): Promise<{ boards: BoardSummary[]; unfiled: { total: number; open: number } }> {
  const [boards, resources] = await Promise.all([
    listBoards(supabase, workspaceId),
    supabase.from("items").select("board_id, resource_status").eq("workspace_id", workspaceId).eq("kind", "resource"),
  ]);
  if (resources.error) throw resources.error;

  const counts = new Map<string | null, { total: number; open: number }>();
  for (const row of resources.data ?? []) {
    const c = counts.get(row.board_id) ?? { total: 0, open: 0 };
    c.total++;
    if (row.resource_status !== "done") c.open++;
    counts.set(row.board_id, c);
  }
  return {
    boards: boards.map((b) => ({ ...b, ...(counts.get(b.id) ?? { total: 0, open: 0 }) })),
    unfiled: counts.get(null) ?? { total: 0, open: 0 },
  };
}

export async function getBoard(supabase: DbClient, id: string): Promise<Board | null> {
  const { data, error } = await supabase.from("boards").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function findBoardByKey(supabase: DbClient, workspaceId: string, key: BoardKey): Promise<Board | null> {
  const { data } = await supabase
    .from("boards")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("auto_key", key)
    .limit(1)
    .maybeSingle();
  return data;
}
