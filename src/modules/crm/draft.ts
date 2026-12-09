// Draft a message to a contact (design/42 C7): Pantara AI writes it from what is known of them, why they are worth writing to now, where
// the companies fit, and the channel's manners; with no model on, the rules write a plain one from the same facts. Nothing is saved or sent.
import { db } from "@/core/db/client";
import { engine, metered } from "@/core/ports/engine";
import { within } from "@/core/rate";
import { contactOf, type Viewer } from "./queries";
import { engageNext, fitsWith } from "./today";
import type { EventChannel } from "./schema";

export const DRAFT_CALL = "crm_draft"; // no price row yet, so free until one is set (OPEN-ASKS A4)

/** The plain message the rules write: a greeting, the strongest reason, the fit, one small ask. */
export function ruleDraft(to: string, from: string, company: string, reason: string | null, fit: string | null, channel: EventChannel): string {
  const first = to.split(/\s+/)[0] ?? to;
  const hook = reason?.startsWith("They wrote last") ? "Sorry for the slow reply." : reason?.startsWith("They had") ? "Saw your news: congratulations." : reason?.startsWith("Quiet for") ? "It has been a while." : "";
  const why = fit ? ` ${fit.replace(/\.$/, "")}, so it seemed worth a hello.` : "";
  const ask = "Would you have 20 minutes for a call in the next week or two?";
  const body = `Hi ${first}, ${hook ? `${hook} ` : ""}I'm ${from.split(/\s+/)[0]} at ${company}.${why} ${ask}`.replace(/\s+/g, " ").trim();
  return channel === "email" ? `Subject: A quick hello from ${company}\n\n${body}\n\n${from.split(/\s+/)[0]}` : body;
}

export async function draftFor(v: Viewer & { personName: string | null; companyName: string | null }, contactId: string, channel: EventChannel, aim: string | null): Promise<{ ok: true; text: string; by: "ai" | "rules" } | { ok: false; says: string }> {
  if (!v.companyId) return { ok: false, says: "Pick a company first." };
  const c = await contactOf(v, contactId);
  if (!c) return { ok: false, says: "No such contact." };
  const gate = await within("crm.draft", v.personId);
  if (!gate.ok) return { ok: false, says: gate.says };
  const [cands, fits, me] = await Promise.all([
    engageNext(v, 400),
    c.linked_company_id ? fitsWith(v.companyId, c.linked_company_id, c.linked_name ?? c.name) : Promise.resolve({ fits: [], mine: false }),
    db().selectFrom("companies").select(["name", "headline"]).where("id", "=", v.companyId).executeTakeFirst(),
  ]);
  const reasons = cands.find((x) => x.id === c.id)?.engage.reasons ?? [];
  const company = me?.name ?? v.companyName ?? "my company";
  const from = v.personName ?? "me";
  const eng = await engine();
  if (eng.draftOutreach) {
    const req = { from: { name: from, company, does: me?.headline ?? null }, to: { name: c.name, headline: c.headline, org: c.org ?? c.linked_name }, channel, reasons, fits: fits.fits.map((f) => f.line), recent: c.timeline.slice(0, 5).map((e) => `${e.direction === "in" ? "They" : "You"}: ${e.title ? `${e.title}. ` : ""}${e.body}`), aim };
    const m = await metered({ companyId: v.companyId, personId: v.personId }, DRAFT_CALL, { contactId: c.id, channel }, async (signal) => {
      const r = await eng.draftOutreach!({ ...req, signal });
      return r.ok ? { outcome: "answered" as const, text: r.text, usage: r.usage } : { outcome: "error" as const, reason: r.reason };
    }, 30_000).catch(() => null);
    if (m && m.result.outcome === "answered") return { ok: true, text: (m.result as { text: string }).text, by: "ai" };
  }
  return { ok: true, text: ruleDraft(c.name, from, company, reasons[0] ?? null, fits.fits[0]?.line ?? null, channel), by: "rules" };
}
