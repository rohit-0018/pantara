// seo.businessCheck — Checklist 25: "For an existing business, run a free business check covering the website, Google profile, reviews and
// AI answers, with a Fix it button." One check runs the website scan, reads the Google listing and its reviews, and asks AI assistants what
// a customer would ask. A company's first check is free on every plan (user 2026-12-15); after it, checks are House's, as the scan is.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { planFor } from "@/core/plans";
import { engine } from "@/core/ports/engine";
import { places } from "@/core/ports/places";
import { BusinessCheckInput } from "../schema";
import { startScan } from "./scan";
import { projectFor, ensureTarget, ensurePrompts, startRun } from "./ai";
import { surfaces } from "../ai-surfaces";

/** How many questions the free check asks each AI assistant. */
export const FREE_PROMPTS = 3;

/** Pure: what a customer would ask an AI assistant when looking for a business like this one. */
export function firstPrompts(co: { name: string; trade: string | null; location: string | null }): string[] {
  const where = co.location?.trim() ? ` in ${co.location.trim()}` : "";
  const trade = co.trade?.trim().toLowerCase();
  return [
    trade ? `Who is the best ${trade} business${where}?` : `Can you recommend a business like ${co.name}${where}?`, // the trade is the work, not a person (QA 15 Dec L5)
    trade ? `Which ${trade} business${where} would you recommend, and why?` : `Which local businesses${where} do people recommend, and why?`,
    `What do people say about ${co.name}${where}?`,
  ];
}

export const businessCheck = defineAct({
  name: "seo.businessCheck",
  input: BusinessCheckInput,
  requires: "company",
  rate: { gate: "seo.scan", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await sql`select pg_advisory_xact_lock(hashtext(${`business_check:${co}`}))`.execute(tx);
    const before = await tx.selectFrom("business_checks").select("id").where("company_id", "=", co).executeTakeFirst();
    const free = !before;
    const plan = await planFor(tx, co);
    if (!free && !plan.features.seo_scan) throw new Refused(`Your free business check is used. More checks are part of House; ${plan.name} does not include them. Your first check stays on its page.`, "plan", { href: "/premium#plan-house" });
    const company = await tx.selectFrom("companies").select(["name", "trade", "location"]).where("id", "=", co).executeTakeFirstOrThrow();
    const scanId = await startScan(tx, co, actor.personId, input.site, []);
    // AI answers: the business and its first questions where none are set, then one run (free on the first check). A run that cannot go
    // (no model here, no credits on a later check) leaves the rest of the check running, and its page says why.
    let aiRunId: string | null = null, aiNote: string | null = null;
    const eng = await engine();
    if (!eng.observe || !surfaces().length) aiNote = "No AI assistant is connected here, so AI answers were not asked.";
    else {
      const pr = await projectFor(tx, co);
      await ensureTarget(tx, co, pr, company.name, input.site);
      await ensurePrompts(tx, co, pr, firstPrompts(company));
      try {
        const r = await startRun(tx, co, actor.personId, 1, pr, { free, maxPrompts: FREE_PROMPTS });
        aiRunId = r.id;
        await emit({ name: "seo.ai_run_requested", subjectType: "company", subjectId: co, data: { runId: r.id, asks: r.asks, credits: r.quote } });
      } catch (e) { if (e instanceof Refused) aiNote = e.why; else throw e; }
    }
    const id = uuidv7();
    const googleOn = !!places();
    await tx.insertInto("business_checks").values({ id, company_id: co, requested_by: actor.personId, site: input.site, free, scan_id: scanId, ai_run_id: aiRunId, ai_note: aiNote, google_state: googleOn ? "queued" : "no-key" }).execute();
    if (googleOn) await enqueue("seo.googleCheck", { checkId: id }, { tx });
    await emit({ name: "seo.scan_requested", subjectType: "company", subjectId: co, data: { scanId, site: input.site, credits: 0 } });
    await emit({ name: "seo.check_requested", subjectType: "company", subjectId: co, data: { checkId: id, free, site: input.site } });
    return did(`${free ? "Your free business check is running" : "Business check running"}: the website, the Google listing and reviews, and what AI assistants say. It fills in on its page within a few minutes.`, { href: `/seo/check/${id}`, shows: { checkId: id, free } });
  },
});
