import "server-only";
import type { JobStatus, Kind, KindChoice, ResourceStatus } from "@/config/items";
import { limits } from "@/config/items";
import { classifyLink } from "@/lib/links/classify";
import { normalizeUrl, parseUrl } from "@/lib/links/normalize";
import { fetchLinkPreview } from "@/lib/links/preview";
import type { Database, Item } from "@/types/database";
import { findBoardByKey } from "./boards";
import type { DbClient } from "./types";

type ItemInsert = Database["public"]["Tables"]["items"]["Insert"];

export type AddLinkInput = {
  workspaceId: string;
  userId: string;
  url: string;
  /** Optional hints from the client (e.g. the page title the extension saw). */
  title?: string | null;
  notes?: string | null;
  /** "auto" (default) lets GoalSeek decide from the URL. */
  kind?: KindChoice | null;
};

export type AddLinkResult =
  | { ok: true; item: Item }
  | { ok: false; reason: "invalid_url" | "duplicate"; item?: Item }
  | { ok: false; reason: "error"; message: string };

const clip = (value: string | null | undefined, max: number) => (value ? value.slice(0, max) : null);

/** The other side of a link saved as "both". */
const otherKind = (kind: "job" | "resource"): "job" | "resource" => (kind === "job" ? "resource" : "job");

/**
 * Add a link to a workspace: validate, de-duplicate, fetch a preview, decide
 * whether it's a Job, a Resource or Unsorted, and insert. Shared by the web
 * form, the Android share target and the capture API so they all behave the same.
 */
export async function addLink(supabase: DbClient, input: AddLinkInput): Promise<AddLinkResult> {
  const url = parseUrl(input.url);
  if (!url) return { ok: false, reason: "invalid_url" };
  const normalized = normalizeUrl(url);

  const existing = await supabase
    .from("items")
    .select("*")
    .eq("workspace_id", input.workspaceId)
    .eq("normalized_url", normalized)
    .limit(1)
    .maybeSingle();
  if (existing.data) return { ok: false, reason: "duplicate", item: existing.data };

  const meta = await fetchLinkPreview(url);
  const title = input.title?.trim() || meta.title;
  const guess = classifyLink(url, title);
  const choice = input.kind ?? "auto";
  const kinds: Kind[] =
    choice === "both" ? ["job", "resource"] : choice === "auto" ? [guess.kind] : [choice];

  // Suggest a board for resources, and remember it on unsorted links so
  // sorting them later files them in the right place.
  const board = guess.board ? await findBoardByKey(supabase, input.workspaceId, guess.board) : null;

  const base: Omit<ItemInsert, "kind"> = {
    workspace_id: input.workspaceId,
    url: url.toString(),
    normalized_url: normalized,
    title: clip(title, limits.title),
    description: clip(meta.description, 1000),
    image_url: clip(meta.image, limits.url),
    site_name: clip(meta.siteName ?? url.hostname.replace(/^www\./, ""), 120),
    notes: clip(input.notes, limits.notes),
    added_by: input.userId,
  };

  const { data, error } = await supabase
    .from("items")
    .insert(kinds.map((kind) => ({ ...base, kind, board_id: kind === "job" ? null : (board?.id ?? null) })))
    .select("*");

  if (error) {
    // 23505 = unique violation: someone added the same link a moment ago.
    if (error.code === "23505") return { ok: false, reason: "duplicate" };
    return { ok: false, reason: "error", message: error.message };
  }
  return { ok: true, item: data[0] };
}

/**
 * Move a link to Jobs or Resources. "both" keeps this one as `primary` and
 * adds a copy on the other side, for posts that hold an opening and a resource.
 */
export async function setItemKind(
  supabase: DbClient,
  item: Item,
  choice: "job" | "resource" | "both",
): Promise<{ ok: boolean }> {
  const primary = choice === "both" ? (item.kind === "resource" ? "resource" : "job") : choice;
  const { error } = await supabase.from("items").update({ kind: primary }).eq("id", item.id);
  if (error) return { ok: false };
  if (choice !== "both") return { ok: true };

  const second = otherKind(primary);
  const { error: copyError } = await supabase.from("items").insert({
    workspace_id: item.workspace_id,
    url: item.url,
    normalized_url: item.normalized_url,
    kind: second,
    title: item.title,
    description: item.description,
    image_url: item.image_url,
    site_name: item.site_name,
    notes: item.notes,
    deadline: item.deadline,
    board_id: second === "resource" ? item.board_id : null,
    added_by: item.added_by,
  });
  // A copy may already exist; that's fine.
  return { ok: !copyError || copyError.code === "23505" };
}

/** The other kind's copy of this link, if it was saved as both. */
export async function findTwin(supabase: DbClient, item: Item): Promise<Item | null> {
  if (item.kind === "unsorted") return null;
  const { data } = await supabase
    .from("items")
    .select("*")
    .eq("workspace_id", item.workspace_id)
    .eq("normalized_url", item.normalized_url)
    .eq("kind", otherKind(item.kind))
    .maybeSingle();
  return data;
}

const LIST_LIMIT = 500;

export type JobFilters = { ownerId?: string; statuses?: JobStatus[] };

export async function listJobs(supabase: DbClient, workspaceId: string, filters: JobFilters = {}): Promise<Item[]> {
  let query = supabase.from("items").select("*").eq("workspace_id", workspaceId).eq("kind", "job");
  if (filters.ownerId) query = query.eq("owner_id", filters.ownerId);
  if (filters.statuses?.length) query = query.in("job_status", filters.statuses);
  const { data, error } = await query
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data ?? [];
}

export type ResourceFilters = {
  /** A board id, or null for resources on no board. Leave out for all. */
  boardId?: string | null;
  status?: ResourceStatus;
};

export async function listResources(
  supabase: DbClient,
  workspaceId: string,
  filters: ResourceFilters = {},
): Promise<Item[]> {
  let query = supabase.from("items").select("*").eq("workspace_id", workspaceId).eq("kind", "resource");
  if (filters.boardId === null) query = query.is("board_id", null);
  else if (filters.boardId) query = query.eq("board_id", filters.boardId);
  if (filters.status) query = query.eq("resource_status", filters.status);
  const { data, error } = await query
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data ?? [];
}

export async function listUnsorted(supabase: DbClient, workspaceId: string): Promise<Item[]> {
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("kind", "unsorted")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data ?? [];
}

/** Jobs and resources that have a date set: the input for the Today agenda. */
export async function listDated(supabase: DbClient, workspaceId: string): Promise<Item[]> {
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .eq("workspace_id", workspaceId)
    .neq("kind", "unsorted")
    .or("deadline.not.is.null,next_step_on.not.is.null")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data ?? [];
}

export async function getItem(supabase: DbClient, id: string): Promise<Item | null> {
  const { data, error } = await supabase.from("items").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/** How many resources are not done yet. */
export async function countOpenResources(supabase: DbClient, workspaceId: string): Promise<number> {
  const { count, error } = await supabase
    .from("items")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("kind", "resource")
    .neq("resource_status", "done");
  if (error) throw error;
  return count ?? 0;
}
