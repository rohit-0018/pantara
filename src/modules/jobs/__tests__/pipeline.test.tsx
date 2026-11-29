// An investor's own deal pipeline on a raise (Capital Tab: Investor Pro notes, stages, reminders; 0118).
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => "/" }));
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import { post } from "../acts/post";
import { setPipeline } from "../acts/pipeline";
import { pipelineOf, pipelineFor } from "../market-queries";
import { RaisePipeline } from "../ui/job/RaisePipeline";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck } from "../../../../tests/setup/helpers";

async function company(plan?: "house") { const p = await makePerson(); const co = await makeCompany(p.id, plan ? { plan } : {}); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("the investor's pipeline", () => {
  it("keeps a Pro investor's stage, note and reminder on a raise it reads; refuses Investor; reminds once when due; only its own rows", async () => {
    // @spec docs/Pantara-Capital-Tab.pdf · notes, a watch list and a deal pipeline (Pro: notes, stages, reminders)
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#7c3aed", hue_room: "#ede9fe", hue_deep: "#4c1d95", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    const raiser = await company("house"); await passRaiserCheck(raiser.co.id);
    const pro = await company(); await passInvestorCheck(pro.co.id, "investor_pro");
    const basic = await company(); await passInvestorCheck(basic.co.id, "investor");
    const { jobId } = shows(await post({ title: "Seed round", description: "", fieldId: "CP", price: "2000000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: raiser.actor })) as { jobId: string };
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    shows(await setPipeline({ jobId, stage: "talking", note: "Ask about churn", remindOn: tomorrow }, { actor: pro.actor }));
    expect(await pipelineFor(pro.co.id, jobId)).toEqual({ stage: "talking", note: "Ask about churn", remind_on: tomorrow });
    expect(await setPipeline({ jobId, stage: "talking", note: "", remindOn: null }, { actor: basic.actor })).toMatchObject({ ok: false, code: "plan" });
    expect(await setPipeline({ jobId, stage: "talking", note: "", remindOn: "2001-01-01" }, { actor: pro.actor })).toMatchObject({ ok: false, code: "input" });
    expect((await pipelineOf(pro.co.id)).map((r) => [r.title, r.stage])).toEqual([["Seed round", "talking"]]);
    expect(await pipelineOf(raiser.co.id)).toEqual([]); // the raiser never sees it
    // due: told once, to the person who set it
    await db().updateTable("raise_pipeline").set({ remind_on: new Date(Date.now() - 86_400_000) }).where("company_id", "=", pro.co.id).execute();
    for (let i = 0; i < 2; i++) { await enqueue("capital.reminders", {}, { runAt: new Date(Date.now() - 60_000) }); await runOnce(10_000, "test"); }
    const told = await db().selectFrom("notifications").select(["title", "body", "person_id"]).where("kind", "=", "capital.reminder").where("company_id", "=", pro.co.id).execute();
    expect(told).toEqual([{ title: "Reminder: Seed round", body: "Ask about churn", person_id: pro.p.id }]);
  });

  it("draws the Pro form with the saved stage, and the watch-list line on Investor", () => {
    const pro = renderToStaticMarkup(<RaisePipeline jobId="00000000-0000-7000-8000-000000000001" pro row={{ stage: "diligence", note: "x", remind_on: null }} gate={{ ok: true }} />);
    expect(pro).toMatch(/<option value="diligence" selected="">Diligence<\/option>/); expect(pro).toContain("Only your company sees this.");
    expect(renderToStaticMarkup(<RaisePipeline jobId="00000000-0000-7000-8000-000000000001" pro={false} row={null} gate={{ ok: true }} />)).toContain("Notes, stages and reminders come with");
  });
});
