// The one writer of a post's removal: a root's reply_count counts its live replies, so it moves only when a reply's state flips (QA W3-9).
import type { Tx } from "./db/client";

export async function setPostRemoved(t: Tx, id: string, removed: boolean): Promise<boolean> {
  const p = await t.updateTable("posts").set({ deleted_at: removed ? new Date() : null }).where("id", "=", id).where("deleted_at", removed ? "is" : "is not", null).returning("parent_id").executeTakeFirst();
  if (p?.parent_id) await t.updateTable("posts").set((eb) => ({ reply_count: eb("reply_count", removed ? "-" : "+", 1) })).where("id", "=", p.parent_id).execute();
  return !!p;
}
