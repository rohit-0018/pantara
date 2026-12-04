// A connection is the person's own: every read is by the viewer (client chat 2026-12-02: Notion-style integrations).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export type GoogleConnection = { email: string; state: "live" | "reconnect"; since: Date };

export async function googleConnectionOf(viewer: Actor | null): Promise<GoogleConnection | null> {
  if (!viewer?.personId) return null;
  const r = await db().selectFrom("google_connections").select(["email", "state", "created_at"]).where("person_id", "=", viewer.personId).executeTakeFirst();
  return r ? { email: r.email, state: r.state === "live" ? "live" : "reconnect", since: r.created_at } : null;
}
