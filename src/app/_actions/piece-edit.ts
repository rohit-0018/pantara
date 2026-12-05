"use server";
// A document piece edited in the side panel: its next version, then its Google Doc copy when the member keeps it in step (owner 2026-12-05).
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { viewer } from "@/core/session";
import { editPiece } from "@/modules/studio/acts/edit-piece";
import { aiWorkById, versionsOf } from "@/modules/studio/ai-queries";
import { lockedSources } from "@/modules/studio/piece-text";
import { writeDoc } from "@/modules/connectors/acts/google";
import { docCopyOf, docForEdit } from "@/modules/connectors/queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type PieceDocCopy = { name: string; link: string } & ({ revision: string } | { revision: null; says: string });
export type DriveSaid = { ok: boolean; says: string; link: string };

async function copyOf(workId: string) {
  const actor = await viewer();
  const w = actor?.companyId && UUID.test(workId) ? await aiWorkById(workId, actor.companyId) : null;
  if (!w || !actor?.personId) return null;
  const ids = (await versionsOf(w.root_id ?? w.id, actor.companyId!)).map((v) => v.id);
  const copy = await docCopyOf(actor.personId, ids);
  return copy ? { actor, w, copy } : null;
}

/** The piece's Google Doc copy and the revision the editor opens on, or null when it has none. */
export async function pieceDocCopyAction(workId: string): Promise<PieceDocCopy | null> {
  const c = await copyOf(String(workId));
  if (!c) return null;
  const d = await docForEdit(c.actor, c.copy.file);
  const base = { name: c.copy.name, link: c.copy.link };
  if (!d.ok) return { ...base, revision: null, says: d.says };
  return d.unsupported ? { ...base, revision: null, says: `The Google Doc uses ${d.unsupported} this editor can't keep, so it stays as it is.` } : { ...base, revision: d.revision };
}

/** Saves the edit as the piece's next version; with `revision`, writes the same text to its Google Doc. A Doc that refuses never undoes the version. */
export async function editPieceAction(workId: string, json: string, revision: string | null = null): Promise<Outcome> {
  let doc: unknown = null;
  try { doc = typeof json === "string" && json.length <= 1_000_000 ? JSON.parse(json) : null; } catch { /* the act refuses a missing document */ }
  const r = await editPiece({ workId, doc });
  if (!r.ok || typeof revision !== "string") return r;
  const next = (r.shows as { workId: string }).workId;
  const c = await copyOf(next);
  if (!c) return r;
  const say = (ok: boolean, says: string): Outcome => ({ ...r, shows: { ...(r.shows as object), drive: { ok, says, link: c.copy.link } satisfies DriveSaid } });
  // the Doc keeps markdown tables as tables but code, quotes and rules as text, so those would not line up (owner 2026-12-05)
  if (lockedSources(c.w.body ?? "").some((s) => !s.trimStart().startsWith("|"))) return say(false, "The Google Doc was not updated: this document has parts it keeps differently. Update it in Google Docs.");
  const content = (doc as { content: unknown[] }).content;
  const g = await writeDoc({ file: c.copy.file, revision: revision.slice(0, 200), doc: { type: "doc", content: [{ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: c.w.title }] }, ...content] } });
  return say(g.ok, g.ok ? "The Google Doc in your Drive is updated too." : `The Google Doc was not updated: ${g.says}`);
}
