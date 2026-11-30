import { NextResponse, type NextRequest } from "next/server";
import { readApiKey, hashApiKey } from "@/lib/api-keys";
import { addLink } from "@/lib/data/items";
import { extractFirstUrl } from "@/lib/links/normalize";
import { createAdminClient } from "@/lib/supabase/admin";
import { captureSchema } from "@/lib/validation";
import { copy } from "@/config/site";

/**
 * POST /api/capture
 * Save a link with a personal API key. Used by the browser extension,
 * Android share and iPhone Shortcut.
 *
 *   Authorization: Bearer gs_xxx
 *   Content-Type: application/json
 *   { "url": "https://...", "title"?: "...", "notes"?: "...", "kind"?: "auto" | "job" | "resource" | "both", "workspaceId"?: "uuid" }
 *
 * `text` may be sent instead of `url`; the first link in it is used.
 * Without `kind`, GoalSeek files the link as a Job, a Resource, or Unsorted.
 */

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, x-api-key",
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: CORS_HEADERS });
}

type CaptureError = Exclude<keyof typeof copy.capture, "created" | "duplicate">;

/** An error with a machine code and a sentence a person can read. */
function fail(error: CaptureError, status: number, extra: Record<string, unknown> = {}) {
  return json({ error, message: copy.capture[error], ...extra }, status);
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  const key = readApiKey(request.headers);
  if (!key) return fail("missing_api_key", 401);

  // The admin client bypasses RLS, so every permission check below is explicit.
  const supabase = createAdminClient();
  const { data: apiKey } = await supabase
    .from("api_keys")
    .select("id, user_id, revoked_at")
    .eq("key_hash", hashApiKey(key))
    .maybeSingle();
  if (!apiKey || apiKey.revoked_at) return fail("invalid_api_key", 401);

  const body = await request.json().catch(() => null);
  const parsed = captureSchema.safeParse(body);
  if (!parsed.success) return fail("invalid_body", 400, { details: parsed.error.issues });

  const url = parsed.data.url ?? (parsed.data.text ? extractFirstUrl(parsed.data.text) : null);
  if (!url) return fail("missing_url", 400);

  // Pick the workspace: the one asked for (if the key owner is a member) or their default.
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, joined_at")
    .eq("user_id", apiKey.user_id)
    .order("joined_at", { ascending: true });
  const { data: profile } = await supabase
    .from("profiles")
    .select("default_workspace_id")
    .eq("id", apiKey.user_id)
    .single();

  const memberOf = new Set((memberships ?? []).map((m) => m.workspace_id));
  const wanted = parsed.data.workspaceId ?? profile?.default_workspace_id ?? null;
  if (parsed.data.workspaceId && !memberOf.has(parsed.data.workspaceId)) {
    return fail("workspace_forbidden", 403);
  }
  const workspaceId = wanted && memberOf.has(wanted) ? wanted : memberships?.[0]?.workspace_id;
  if (!workspaceId) return fail("no_workspace", 400);

  const result = await addLink(supabase, {
    workspaceId,
    userId: apiKey.user_id,
    url,
    title: parsed.data.title,
    notes: parsed.data.notes,
    kind: parsed.data.kind ?? (parsed.data.category === "job" ? "job" : "auto"),
  });

  await supabase.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", apiKey.id);

  if (result.ok) return json({ status: "created", message: copy.capture.created, item: { id: result.item.id, title: result.item.title, kind: result.item.kind } }, 201);
  if (result.reason === "duplicate") return json({ status: "duplicate", message: copy.capture.duplicate, item: result.item ? { id: result.item.id } : null }, 200);
  if (result.reason === "invalid_url") return fail("invalid_url", 400);
  return fail("server_error", 500);
}
