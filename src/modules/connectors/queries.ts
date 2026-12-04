// A connection is the person's own: every read is by the viewer (client chat 2026-12-02: Notion-style integrations).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { GOOGLE_SCOPES } from "@/core/ports/google";

const DRIVE_SCOPE = GOOGLE_SCOPES.find((s) => s.endsWith("/drive.file"))!;

export type GoogleConnection = { email: string; state: "live" | "reconnect"; since: Date; drive: boolean };

export async function googleConnectionOf(viewer: Actor | null): Promise<GoogleConnection | null> {
  if (!viewer?.personId) return null;
  const r = await db().selectFrom("google_connections").select(["email", "state", "created_at", "scopes"]).where("person_id", "=", viewer.personId).executeTakeFirst();
  return r ? { email: r.email, state: r.state === "live" ? "live" : "reconnect", since: r.created_at, drive: r.scopes.split(" ").includes(DRIVE_SCOPE) } : null;
}

export type DriveSaved = { id: string; name: string; link: string; as: string };
/** The only files a mail may share or the Studio may edit, newest first. */
export async function driveSavedOf(personId: string): Promise<DriveSaved[]> {
  const rows = await db().selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", personId).orderBy("at", "desc").limit(50).execute();
  return rows.map((r) => r.data as { file: string; name: string; link: string; as: string }).map((d) => ({ id: d.file, name: d.name, link: d.link, as: d.as }));
}
