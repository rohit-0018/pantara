"use server";
// A document piece edited in the side panel: its next version, then its Google Doc copy when the member keeps it in step (owner 2026-12-05).
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { log } from "@/core/log";
import { viewer } from "@/core/session";
import { editPiece } from "@/modules/studio/acts/edit-piece";
import { aiWorkById, versionsOf } from "@/modules/studio/ai-queries";
import { lockedSources } from "@/modules/studio/piece-text";
import { writeDoc } from "@/modules/connectors/acts/google";
import { docCopyOf, docForEdit } from "@/modules/connectors/queries";
import { toEditor } from "@/modules/connectors/doc-json";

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
export async function editPieceAction(workId: string, json: string, revision: string | null = null, head?: string): Promise<Outcome> {
  let doc: unknown = null;
  try { doc = typeof json === "string" && json.length <= 1_000_000 ? JSON.parse(json) : null; } catch { /* the act refuses a missing document */ }
  const r = await editPiece({ workId, doc, ...(typeof head === "string" && { head }) });
  if (!r.ok || typeof revision !== "string") return r;
  const next = (r.shows as { workId: string }).workId;
  const say = (ok: boolean, says: string, link: string): Outcome => ({ ...r, shows: { ...(r.shows as object), drive: { ok, says, link } satisfies DriveSaid } });
  try {
    const c = await copyOf(next);
    if (!c) return r;
    // the Doc keeps markdown tables as tables but code, quotes and rules as text, so those would not line up (owner 2026-12-05)
    if (lockedSources(c.w.body ?? "").some((s) => !s.trimStart().startsWith("|"))) return say(false, "The Google Doc was not updated: this document has parts it keeps differently. Update it in Google Docs.", c.copy.link);
    const content = (doc as { content: unknown[] }).content;
    // a Doc made from a Word file opens on a Title, one made from text on a Heading 1: the piece's title keeps whichever it has (live check 2026-12-05)
    const d = await docForEdit(c.actor, c.copy.file);
    const top = d.ok ? toEditor(d.pieces.slice(0, 1)).content[0] : undefined;
    const attrs = top?.type === "heading" ? top.attrs : { level: 1 };
    const g = await writeDoc({ file: c.copy.file, revision: revision.slice(0, 200), doc: { type: "doc", content: [{ type: "heading", attrs, content: [{ type: "text", text: c.w.title }] }, ...content] } });
    if (g.ok) return say(true, "The Google Doc in your Drive is updated too.", c.copy.link);
    return say(false, g.code === "unsure" ? "Google did not confirm the Google Doc's update: open it to check." : `The Google Doc was not updated: ${g.says}`, c.copy.link);
  } catch (e) {
    // the version is stored: a failure here must never read as "did not save" (review 2026-12-05)
    log.error({ err: String(e), workId: next }, "the Doc copy after a piece edit failed");
    return say(false, "The Google Doc was not updated: something failed on Pantara's side. Your version is saved; update the Doc in Google Docs.", "");
  }
}
