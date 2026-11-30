import "server-only";
import { z } from "zod";
import { listBoards } from "@/lib/data/boards";
import { findTwin, getItem } from "@/lib/data/items";
import { getMyProfile } from "@/lib/data/profile";
import { getCurrentWorkspace, listMembers } from "@/lib/data/workspaces";
import { todayIn } from "@/lib/format";
import type { ItemDetailData } from "./item-detail";

/** Everything ItemDetail needs, or null if the id is bad or not visible to you. */
export async function loadItemDetail(id: string): Promise<ItemDetailData | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [{ supabase }, profile] = await Promise.all([getCurrentWorkspace(), getMyProfile()]);
  const item = await getItem(supabase, id);
  if (!item) return null;

  const [members, boards, twin] = await Promise.all([
    listMembers(supabase, item.workspace_id),
    listBoards(supabase, item.workspace_id),
    findTwin(supabase, item),
  ]);
  return {
    item,
    members: members.map(({ userId, name }) => ({ userId, name })),
    boards,
    twin,
    today: todayIn(profile.timezone),
  };
}
