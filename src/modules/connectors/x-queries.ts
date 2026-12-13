// A member's X, read only by that member (client 2026-12-13). Pantara keeps the account and its sealed tokens, never a post or a message.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export type XConnection = { username: string; name: string; state: "live" | "reconnect"; since: Date; dms: boolean };

export async function xConnectionOf(viewer: Actor | null): Promise<XConnection | null> {
  if (!viewer?.personId) return null;
  const r = await db().selectFrom("x_connections").select(["username", "name", "state", "created_at", "scopes"]).where("person_id", "=", viewer.personId).executeTakeFirst();
  return r ? { username: r.username, name: r.name, state: r.state === "live" ? "live" : "reconnect", since: r.created_at, dms: r.scopes.split(" ").includes("dm.read") } : null;
}
