"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { copy } from "@/config/site";
import { routes } from "@/config/routes";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { boardNameSchema, boardRenameSchema, formToObject } from "@/lib/validation";
import type { ActionState } from "./state";

export async function createBoardAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = boardNameSchema.safeParse(formToObject(form));
  if (!parsed.success) return { status: "error", message: copy.common.error };

  const { user, supabase, current } = await getCurrentWorkspace();
  if (!current) return { status: "error", message: copy.common.error };

  const { count } = await supabase.from("boards").select("id", { count: "exact", head: true }).eq("workspace_id", current.id);
  const { data, error } = await supabase
    .from("boards")
    .insert({ workspace_id: current.id, name: parsed.data.name, created_by: user.id, position: count ?? 0 })
    .select("id")
    .single();
  if (error?.code === "23505") return { status: "error", message: copy.resources.duplicateName };
  if (error || !data) return { status: "error", message: copy.common.error };

  revalidatePath("/", "layout");
  return { status: "success", data: data.id };
}

export async function renameBoardAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = boardRenameSchema.safeParse(formToObject(form));
  if (!parsed.success) return { status: "error", message: copy.common.error };
  const { supabase } = await getCurrentWorkspace();
  const { error } = await supabase.from("boards").update({ name: parsed.data.name }).eq("id", parsed.data.id);
  if (error?.code === "23505") return { status: "error", message: copy.resources.duplicateName };
  if (error) return { status: "error", message: copy.common.error };
  revalidatePath("/", "layout");
  return { status: "success", message: copy.item.saved };
}

export async function deleteBoardAction(form: FormData): Promise<void> {
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return;
  const { supabase } = await getCurrentWorkspace();
  // Links on the board stay, with no board (see the foreign key in 0003).
  await supabase.from("boards").delete().eq("id", id.data);
  revalidatePath("/", "layout");
  redirect(routes.resources);
}
