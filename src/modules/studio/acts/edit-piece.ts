// studio.editPiece — the member's own edit of a document piece, saved as its next version; no credits (owner 2026-12-05).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { uuidv7 } from "@/core/ids";
import { renderOffice } from "@/core/engine/office";
import { EdDoc } from "@/modules/connectors/schema";
import { officeOf } from "../ai-download";
import { workHref } from "../ai-work";
import { editorToMd, mdToEditor, lockedSources, docSpecOf, deckSpecOf } from "../piece-text";
import { madePiece } from "./ai-work";

const MAX_BODY = 200_000;

export const editPiece = defineAct({
  name: "studio.editPiece",
  input: z.object({ workId: z.string().uuid(), doc: EdDoc }),
  requires: "company",
  rate: { gate: "studio.editPiece", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const { root, next } = await madePiece(tx, actor, input.workId); // may(), the company's own piece, its versions locked
    const w = await tx.selectFrom("studio_ai_works").selectAll().where("id", "=", input.workId).where("company_id", "=", actor.companyId!).where("state", "=", "done").executeTakeFirst();
    if (!w) throw new Refused("That version did not finish, so there is nothing to edit.", "not-done");
    if (w.kind !== "text" || w.html || w.svg || w.picture_id) throw new Refused("Only a written document can be edited here; ask for a change instead.", "not-text");
    if ((w.body ?? "").length > MAX_BODY) throw new Refused("This document is too long to edit here; ask for a change instead.", "too-long");
    const body = editorToMd(input.doc, lockedSources(w.body ?? ""));
    if (body === null) throw new Refused("The tables in this document are not the ones you opened. Close the editor and edit again.", "layout");
    if (!body.trim()) throw new Refused("The document is empty: write something, or cancel.", "empty");
    if (body.length > MAX_BODY) throw new Refused("This document is too long to save here.", "too-long");
    if (body === editorToMd(EdDoc.parse(mdToEditor(w.body ?? "")), lockedSources(w.body ?? ""))) throw new Refused("Nothing changed: edit the text, or cancel.", "unchanged");
    const was = officeOf(w.office);
    const spec = was?.kind === "docx" ? docSpecOf(w.title, body) : was?.kind === "pptx" ? deckSpecOf(w.title, body, was.spec) : was?.spec;
    // a sheet's figures live in its locked tables, so its workbook carries over as it was (owner 2026-12-05)
    const office = was && (await renderOffice(was.kind, spec)).ok ? JSON.stringify({ kind: was.kind, spec }) : null;
    const id = uuidv7();
    await tx.insertInto("studio_ai_works").values({ id, company_id: w.company_id, person_id: actor.personId, plan_id: w.plan_id, seq: w.seq, kind: w.kind, title: w.title, body, office, meta: w.meta === null ? null : JSON.stringify(w.meta),
      state: "done", credits: 0, root_id: root, from_id: w.id, version: next, model: w.model, note: "Edited by hand", finished_at: new Date() }).execute();
    await emit({ name: "piece.edited", subjectType: "studio_plan", subjectId: w.plan_id, data: { workId: id, from: w.id, version: next } });
    return did(`Saved as version ${next}.`, { href: workHref(w.plan_id, id), shows: { workId: id, version: next } });
  },
});
