// A turn in a conversation whose project is out of reach is refused, not run unscoped (design/29 §Projects).
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { encrypt } from "@/core/secret";
import { uuidv7 } from "@/core/ids";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { setEngineForTests, type ConverseRequest, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";

const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", () => ({ viewer: async () => who.actor }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));

describe("POST /api/studio/turn", () => {
  it("refuses a turn whose thread points at a project the company cannot reach, and keeps no words", async () => {
    // @spec §Studio · projects · scope
    const { POST } = await import("@/app/api/studio/turn/route");
    const mk = async () => { const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; };
    const me = await mk(), other = await mk();
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-T${projectId.slice(-5)}`, company_id: other.co.id, title: "Theirs" }).execute();
    const threadId = uuidv7();
    await db().insertInto("assistant_threads").values({ id: threadId, company_id: me.co.id, person_id: me.p.id, title: "t", screen: "/studio", surface: "studio", project_id: projectId }).execute();
    who.actor = me.actor;
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId, message: "raise every price by 10%" }) }));
    expect(res.status).toBe(403);
    expect(await db().selectFrom("assistant_turns").select("id").where("thread_id", "=", threadId).execute()).toHaveLength(0);
  });

  it("sends attached files to the model with that one message at the files' price, keeps only their names, and refuses a bad file before anything is kept or charged", async () => {
    // client call 2026-11-07 (01:45); design/09 §Attachments
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    let got: ConverseRequest | null = null;
    setEngineForTests({ ...rulesEngine, name: "claude", converse: async (req: ConverseRequest) => { got = req; req.onText("pitch.pdf: a seed deck asking for £250,000."); return { outcome: "answered", text: "pitch.pdf: a seed deck asking for £250,000." }; } } as DecisionEngine);
    try {
      const pdf = Buffer.from("%PDF-1.7\n%%EOF").toString("base64");
      const bad = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "read this", files: [{ name: "deck.pdf", data: Buffer.from("MZ not a pdf").toString("base64") }] }) }));
      expect(await bad.json()).toMatchObject({ ok: false, says: "deck.pdf is not a PDF, whatever its name says." });
      expect(await db().selectFrom("assistant_threads").select("id").where("company_id", "=", co.id).execute()).toHaveLength(0);
      const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "what does my deck need?", files: [{ name: "pitch.pdf", data: pdf }] }) }));
      await res.text(); // the stream runs to its end
      expect(got!.documents!.map((d) => [d.name, d.kind])).toEqual([["pitch.pdf", "pdf"]]);
      expect(got!.message).toBe("what does my deck need?");
      const kept = await db().selectFrom("assistant_turns as t").innerJoin("assistant_threads as h", "h.id", "t.thread_id").select(["t.role", "t.body"]).where("h.company_id", "=", co.id).orderBy("t.created_at").execute();
      expect(kept[0]!.body).toBe("what does my deck need?\n\n(Attached to this message: pitch.pdf)");
      expect(JSON.stringify(kept)).not.toContain(pdf);
      const spent = await db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", co.id).where("reason", "like", "spend:%").execute();
      expect(spent).toEqual([{ delta: -5, reason: "spend:answer_doc" }]);
    } finally { setEngineForTests(null); }
  });

  it("charges a plain turn when the model did not read the files (the rules answered), and says they were not read", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    setEngineForTests(rulesEngine);
    try {
      const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "Open a second cafe in Central London with a fit-out, a shop sign and a launch", files: [{ name: "costs.csv", data: Buffer.from("rent,2400").toString("base64") }] }) }));
      expect(await res.text()).toContain("not read");
      const moves = await db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", co.id).where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).orderBy("id").execute();
      expect(moves).toEqual([{ delta: -5, reason: "spend:answer_doc" }, { delta: 4, reason: "refund:answer_doc" }]);
    } finally { setEngineForTests(null); }
  });

  const moves = (companyId: string) => db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", companyId).where((eb) => eb.or([eb("reason", "like", "spend:%"), eb("reason", "like", "refund:%")])).orderBy("id").execute();

  it("a turn the rules answered is charged a plain turn, not the picked model's weight, and a malformed model cookie is no pick", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    vi.stubEnv("ENGINE_MODEL_CHOICES", "a/top|Top|3"); _resetEnvForTests();
    setEngineForTests(rulesEngine);
    try {
      const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", headers: { cookie: "pantara_model=%E0%A4%A" }, body: JSON.stringify({ message: "what is waiting on me?" }) }));
      await res.text();
      expect(await moves(co.id)).toEqual([{ delta: -3, reason: "spend:answer" }, { delta: 2, reason: "refund:answer" }]);
    } finally { setEngineForTests(null); vi.unstubAllEnvs(); _resetEnvForTests(); }
  });

  it("an own key that does not answer says so, from the rules, and takes no credit", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    await db().insertInto("company_model_keys").values({ company_id: co.id, provider: "anthropic", key_enc: encrypt("sk-ant-" + "c".repeat(40)), hint: "cccc", model: "claude-sonnet-5-5" }).execute();
    setEngineForTests({ ...rulesEngine, name: "claude", converse: async () => ({ outcome: "error", reason: "no-model" }) } as DecisionEngine);
    try {
      const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "what is waiting on me?" }) }));
      const body = await res.text();
      expect(body).toContain("own model key did not answer");
      expect(body).not.toContain("The AI model is out of reach");
      expect(await moves(co.id)).toEqual([]);
    } finally { setEngineForTests(null); }
  });

  it("a spent daily budget is said as itself with when it frees up, never as the model out of reach (user 2026-11-29)", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); who.actor = await actorFor(p.id, co.id, "owner");
    const at = new Date(Date.now() + 2 * 3600_000).toISOString();
    setEngineForTests({ ...rulesEngine, name: "claude", converse: async () => ({ outcome: "error", reason: `no-model:budget:${at}` }) } as DecisionEngine);
    try {
      const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "what is waiting on me?" }) }));
      const body = await res.text();
      expect(body).toContain("AI allowance for today is used up");
      expect(body).toMatch(/frees up at about \d{2}:\d{2}/);
      expect(body).not.toContain("The AI model is out of reach");
    } finally { setEngineForTests(null); }
  });
});
