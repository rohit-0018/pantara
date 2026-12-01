// studio.makePiece: one piece asked for on its own becomes a one-row Pantara AI plan, then quoted (client call 2026-11-21, 01:30:55).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES } from "@/core/money";
import { aiKindOf, aiCriteria, PREVIEW_KIND, withoutBusinessShop, type AiKind } from "@/core/engine/cut";
import { estimate } from "./plan";
import type { PlanRow } from "../schema";

export const MakePieceInput = z.object({
  /** the piece as a noun phrase: "Brand identity for a dog meme coin" */ title: z.string().trim().min(3).max(160),
  /** the deliverable in a few words */ what: z.string().trim().max(120).optional(),
  /** what the member said it is for, in their words */ scope: z.string().trim().max(600).optional(),
});

const FIELD_OF: Partial<Record<AiKind, string>> = { website: "DS", "brand identity": "DS", "logo concept": "DS", "design concept": "DS", "token image concept": "DS", "signage concept": "DS", "web prototype": "DS", tokenomics: "TK", "research report": "RS", "supplier research": "RS", "marketing plan": "GR", "social content": "GR", copy: "GR" };

/** Pure: the kind Pantara AI makes for a title asked for on its own, and the field it sits in; null when it is not a piece Pantara AI makes. */
export function pieceOf(title: string): { kind: AiKind; fieldId: string } | null {
  const kind = aiKindOf(title, "GN") ?? aiKindOf(title, "DS");
  if (!kind) return null;
  // a site asked for on its own is made as Claude would make it, finished; an app or a shop as a clickable prototype (client call 2026-11-24, 01:51:27)
  if (kind === PREVIEW_KIND) return { kind: /\b(apps?|shops?|stores?|e-?commerce|carts?|portals?|dashboards?)\b/i.test(withoutBusinessShop(title)) ? "web prototype" : "website", fieldId: "DS" };
  return { kind, fieldId: FIELD_OF[kind] ?? "GN" };
}

export const makePiece = defineAct({
  name: "studio.makePiece",
  input: MakePieceInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const piece = pieceOf(input.title);
    if (!piece) throw new Refused("Pantara AI does not make that on its own: it is work for a supplier. Describe the goal and I can plan it as jobs.", "not-ai");
    const open = await tx.selectFrom("fields").select("id").where("id", "=", piece.fieldId).where("open", "=", true).executeTakeFirst();
    const currency = CURRENCIES.find((c) => c === actor.settings?.currency) ?? "GBP";
    const row: PlanRow = { seq: 1, title: input.title, fieldId: open ? piece.fieldId : "GN", typeCode: null, price: null, currency, scope: input.scope ?? null, phase: "build", criteria: aiCriteria(piece.kind), dependsOn: [], gap: true,
      ai: { kind: piece.kind, what: input.what ?? null, aiHours: null, marketWeeks: null }, by: "ai" };
    const est = await estimate([row], actor, false);
    const id = uuidv7();
    await tx.insertInto("studio_plans").values({ id, company_id: actor.companyId!, person_id: actor.personId, objective: input.title, state: "draft", path: "piece", rows: JSON.stringify(est.rows.map((r) => ({ ...r, price: r.price?.toString() ?? null }))), dependencies: JSON.stringify([]), estimate: JSON.stringify(est.estimate) }).execute();
    await emit({ name: "studio.piece_planned", subjectType: "studio_plan", subjectId: id, data: { kind: piece.kind } });
    return did(`Saved "${input.title}" for Pantara AI to make; its price in credits comes next.`, { href: `/studio/${id}`, shows: { planId: id, seq: 1 } });
  },
});
