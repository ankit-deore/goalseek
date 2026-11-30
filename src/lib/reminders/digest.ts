import { reminderRules } from "@/config/items";
import type { Item } from "@/types/database";
import { buildAgenda, type AgendaEntry } from "./agenda";

export type Digest = {
  /** Apply-by deadlines, follow-ups and resource due dates coming up. */
  agenda: AgendaEntry[];
  /** Links still waiting in the Unsorted tray. */
  unsorted: Item[];
};

/**
 * Pick what goes in one person's daily email from the items in their
 * workspaces. An item counts for you if you own it, or if nobody does yet.
 */
export function buildDigest(items: Item[], userId: string, today: string, now = new Date()): Digest {
  const relevant = items.filter((i) => i.owner_id === userId || i.owner_id === null);

  const agenda = buildAgenda(relevant, today, reminderRules.digestWindowDays).slice(0, reminderRules.maxItemsPerSection);

  const cutoff = now.getTime() - reminderRules.unsortedAfterDays * 24 * 60 * 60 * 1000;
  const unsorted = relevant
    .filter((i) => i.kind === "unsorted" && Date.parse(i.created_at) < cutoff)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(0, reminderRules.maxItemsPerSection);

  return { agenda, unsorted };
}

export function isDigestEmpty(d: Digest): boolean {
  return d.agenda.length === 0 && d.unsorted.length === 0;
}
