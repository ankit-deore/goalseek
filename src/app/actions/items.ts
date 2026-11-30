"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { copy } from "@/config/site";
import { routes } from "@/config/routes";
import { addLink, getItem, setItemKind } from "@/lib/data/items";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { JOBS_VIEW_COOKIE } from "@/lib/jobs-view";
import {
  addLinkSchema,
  formToObject,
  jobStatusUpdateSchema,
  jobUpdateSchema,
  jobViewSchema,
  resourceStatusUpdateSchema,
  resourceUpdateSchema,
  setKindSchema,
} from "@/lib/validation";
import type { Item } from "@/types/database";
import type { ActionState } from "./state";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Counts, boards and lists show up across the app shell, so refresh it all. */
function refreshApp() {
  revalidatePath("/", "layout");
}

const listFor = (item: Pick<Item, "kind">) =>
  item.kind === "job" ? routes.jobs : item.kind === "resource" ? routes.resources : routes.today;

export async function addLinkAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = addLinkSchema.safeParse(formToObject(form));
  if (!parsed.success) return { status: "error", message: copy.add.invalidUrl };

  const { user, supabase, current } = await getCurrentWorkspace();
  if (!current) return { status: "error", message: copy.common.error };

  const result = await addLink(supabase, {
    workspaceId: current.id,
    userId: user.id,
    url: parsed.data.url,
    kind: parsed.data.kind,
  });
  if (!result.ok) {
    if (result.reason === "invalid_url") return { status: "error", message: copy.add.invalidUrl };
    if (result.reason === "duplicate") return { status: "error", message: copy.add.duplicate };
    return { status: "error", message: copy.common.error };
  }

  refreshApp();
  const where = parsed.data.kind === "both" ? copy.add.whereBoth : copy.add.where[result.item.kind];
  return { status: "success", message: result.item.title ?? result.item.url, data: result.item.id, detail: where };
}

/** Sort a link into Jobs, Resources or both. */
export async function setKindAction(form: FormData): Promise<void> {
  const parsed = setKindSchema.safeParse(formToObject(form));
  if (!parsed.success) return;
  const { supabase } = await getCurrentWorkspace();
  const item = await getItem(supabase, parsed.data.id);
  if (!item) return;
  await setItemKind(supabase, item, parsed.data.kind);
  refreshApp();
}

export async function updateJobStatusAction(form: FormData): Promise<void> {
  const parsed = jobStatusUpdateSchema.safeParse(formToObject(form));
  if (!parsed.success) return;
  const { user, supabase } = await getCurrentWorkspace();

  const { data: item } = await supabase.from("items").select("owner_id, applied_on").eq("id", parsed.data.id).single();
  const status = parsed.data.status;
  await supabase
    .from("items")
    .update({
      job_status: status,
      // Acting on a job nobody owns makes you its owner.
      owner_id: item?.owner_id ?? (status !== "to_apply" ? user.id : null),
      // Record the applied date the first time a job moves past "To apply".
      applied_on: item?.applied_on ?? (status !== "to_apply" ? new Date().toISOString().slice(0, 10) : null),
    })
    .eq("id", parsed.data.id);
  refreshApp();
}

export async function updateResourceStatusAction(form: FormData): Promise<void> {
  const parsed = resourceStatusUpdateSchema.safeParse(formToObject(form));
  if (!parsed.success) return;
  const { supabase } = await getCurrentWorkspace();
  await supabase.from("items").update({ resource_status: parsed.data.status }).eq("id", parsed.data.id);
  refreshApp();
}

export async function updateItemAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const raw = formToObject(form);
  const schema = raw.kind === "job" ? jobUpdateSchema : resourceUpdateSchema;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? copy.common.error };
  }
  const { id, ...fields } = parsed.data;
  const { supabase } = await getCurrentWorkspace();

  const { error } = await supabase.from("items").update(fields).eq("id", id);
  if (error) return { status: "error", message: copy.common.error };

  refreshApp();
  return { status: "success", message: copy.item.saved };
}

export async function deleteItemAction(form: FormData): Promise<void> {
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return;
  const { supabase } = await getCurrentWorkspace();
  const item = await getItem(supabase, id.data);
  await supabase.from("items").delete().eq("id", id.data);
  refreshApp();
  redirect(item ? listFor(item) : routes.today);
}

/** Remember the chosen Jobs view on this device. */
export async function setJobsViewAction(form: FormData): Promise<void> {
  const view = jobViewSchema.safeParse(form.get("view"));
  if (!view.success) return;
  const store = await cookies();
  store.set(JOBS_VIEW_COOKIE, view.data, { path: "/", httpOnly: true, sameSite: "lax", maxAge: ONE_YEAR, secure: true });
  revalidatePath(routes.jobs);
}

/** Used by the Android share target: add the shared link, then open it. */
export async function shareLinkAction(form: FormData): Promise<void> {
  const parsed = addLinkSchema.safeParse(formToObject(form));
  if (!parsed.success) redirect(routes.today);

  const { user, supabase, current } = await getCurrentWorkspace();
  if (!current) redirect(routes.today);

  const title = typeof form.get("title") === "string" ? (form.get("title") as string) : null;
  const result = await addLink(supabase, { workspaceId: current.id, userId: user.id, url: parsed.data.url, title });
  refreshApp();
  const item = result.ok ? result.item : result.reason === "duplicate" ? result.item : undefined;
  redirect(item ? routes.item(item.id) : routes.today);
}
