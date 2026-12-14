// A connection is the person's own: every read is by the viewer (client chat 2026-12-02: Notion-style integrations).
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { sql } from "kysely";
import { within } from "@/core/rate";
import { googleAccess, markReconnect } from "@/core/google-access";
import { GOOGLE_SCOPES, GMAIL_READ_SCOPE, googlePort, GoogleAuthLost, type DocBlock, type DocForEdit } from "@/core/ports/google";
import { DriveId } from "./schema";

const DRIVE_SCOPE = GOOGLE_SCOPES.find((s) => s.endsWith("/drive.file"))!;

export type GoogleConnection = { email: string; state: "live" | "reconnect"; since: Date; drive: boolean; /** the inbox may be read (gmail.readonly granted) */ reads: boolean };

export async function googleConnectionOf(viewer: Actor | null): Promise<GoogleConnection | null> {
  if (!viewer?.personId) return null;
  const r = await db().selectFrom("google_connections").select(["email", "state", "created_at", "scopes"]).where("person_id", "=", viewer.personId).executeTakeFirst();
  return r ? { email: r.email, state: r.state === "live" ? "live" : "reconnect", since: r.created_at, drive: r.scopes.split(" ").includes(DRIVE_SCOPE), reads: r.scopes.split(" ").includes(GMAIL_READ_SCOPE) } : null;
}

/** The member's own time zone, so a mail's time reads as theirs, not its sender's. */
export async function timezoneOf(personId: string): Promise<string> {
  return (await db().selectFrom("persons").select("timezone").where("id", "=", personId).executeTakeFirst())?.timezone ?? "UTC";
}

export type DriveSaved = { id: string; name: string; link: string; as: string; work?: string };
/** The only files a mail may share or the Studio may edit, newest first. */
export async function driveSavedOf(personId: string): Promise<DriveSaved[]> {
  const rows = await db().selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", personId).orderBy("at", "desc").limit(50).execute();
  return rows.map((r) => r.data as { file: string; name: string; link: string; as: string }).map((d) => ({ id: d.file, name: d.name, link: d.link, as: d.as }));
}

/** The newest Google Doc this person saved from any of these pieces' versions, for the piece editor to keep in step (owner 2026-12-05). */
export async function docCopyOf(personId: string, workIds: string[]): Promise<{ file: string; name: string; link: string } | null> {
  if (!workIds.length) return null;
  const r = await db().selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", personId).where(sql<boolean>`data->>'as' = 'doc'`)
    .where(sql<boolean>`data->>'work' = any(${workIds})`).orderBy("at", "desc").limit(1).executeTakeFirst();
  const d = r?.data as { file: string; name: string; link: string } | undefined;
  return d ? { file: d.file, name: d.name, link: d.link } : null;
}

export type DriveHere = DriveSaved & { work: string; plan: string };
/** What this person saved to Drive from these plans' pieces, one entry per file, newest first. */
export async function driveHere(personId: string, planIds: string[]): Promise<DriveHere[]> {
  if (!planIds.length) return [];
  const rows = await db().selectFrom("events as e").innerJoin("studio_ai_works as w", (j) => j.on(sql<boolean>`w.id::text = e.data->>'work'`))
    .select(["e.data", "w.plan_id"]).where("e.name", "=", "drive.saved").where("e.subject_id", "=", personId).where("w.plan_id", "in", planIds).orderBy("e.at", "desc").limit(50).execute();
  return rows.map((r) => ({ ...(r.data as { file: string; name: string; link: string; as: string; work: string }), plan: r.plan_id })).map((d) => ({ id: d.file, name: d.name, link: d.link, as: d.as, work: d.work, plan: d.plan }));
}

export type DriveView =
  | { ok: true; kind: "doc"; blocks: DocBlock[] } | { ok: true; kind: "sheet"; rows: string[][] } | { ok: true; kind: "file"; work: string | null }
  | { ok: false; says: string };
/** A Doc's or Sheet's content for the panel beside the chat, only for a file Pantara saved for this viewer; it goes to the browser, never the model. */
export async function driveView(viewer: Actor | null, fileId: unknown): Promise<DriveView> {
  const id = DriveId.safeParse(fileId);
  if (!viewer?.personId || !id.success) return { ok: false, says: "That file cannot be shown here." };
  const saved = await db().selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", viewer.personId).where(sql<boolean>`data->>'file' = ${id.data}`).orderBy("at", "desc").limit(1).executeTakeFirst();
  if (!saved) return { ok: false, says: "Only a file Pantara saved to your Drive can be shown here." };
  const d = saved.data as { as: string; work?: string };
  if (d.as !== "doc" && d.as !== "sheet") return { ok: true, kind: "file", work: d.work ?? null };
  const port = googlePort();
  if (!port) return { ok: false, says: "Google is not set up on Pantara yet." };
  const gate = await within("connectors.read", viewer.personId);
  if (!gate.ok) return { ok: false, says: gate.says };
  const a = await googleAccess(viewer.personId);
  if (!a.ok) return { ok: false, says: a.why === "reconnect" ? "Reconnect Google to see it here." : "Connect Google to see it here." };
  const since = new Date();
  try {
    if (d.as === "doc") { const doc = await port.docRead(a.token, id.data); return doc ? { ok: true, kind: "doc", blocks: doc.blocks } : { ok: false, says: "That Doc is no longer in your Drive." }; }
    const rows = await port.sheetRead(a.token, id.data);
    return rows ? { ok: true, kind: "sheet", rows } : { ok: false, says: "That Sheet is no longer in your Drive." };
  } catch (e) {
    if (e instanceof GoogleAuthLost) { await markReconnect(viewer.personId, since); return { ok: false, says: "Reconnect Google to see it here." }; }
    return { ok: false, says: "Google did not answer. Try again in a moment." };
  }
}

export type DocEditView = ({ ok: true } & DocForEdit) | { ok: false; says: string };
/** A Doc Pantara saved for this viewer, read for the side panel's editor with its revision, so a save cannot overwrite a change made since (owner 2026-12-05). */
export async function docForEdit(viewer: Actor | null, fileId: unknown): Promise<DocEditView> {
  const id = DriveId.safeParse(fileId);
  if (!viewer?.personId || !id.success) return { ok: false, says: "That Doc cannot be edited here." };
  const saved = await db().selectFrom("events").select("id").where("name", "=", "drive.saved").where("subject_id", "=", viewer.personId).where(sql<boolean>`data->>'file' = ${id.data}`).where(sql<boolean>`data->>'as' = 'doc'`).limit(1).executeTakeFirst();
  if (!saved) return { ok: false, says: "Only a Google Doc Pantara saved to your Drive can be edited here." };
  const port = googlePort();
  if (!port) return { ok: false, says: "Google is not set up on Pantara yet." };
  const gate = await within("connectors.read", viewer.personId);
  if (!gate.ok) return { ok: false, says: gate.says };
  const a = await googleAccess(viewer.personId);
  if (!a.ok) return { ok: false, says: a.why === "reconnect" ? "Reconnect Google to edit it here." : "Connect Google to edit it here." };
  const since = new Date();
  try {
    const d = await port.docForEdit(a.token, id.data);
    return d ? { ok: true, ...d } : { ok: false, says: "That Doc is no longer in your Drive." };
  } catch (e) {
    if (e instanceof GoogleAuthLost) { await markReconnect(viewer.personId, since); return { ok: false, says: "Reconnect Google to edit it here." }; }
    return { ok: false, says: "Google did not answer. Try again in a moment." };
  }
}
