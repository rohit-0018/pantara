// The way in for other AI tools (Checklist Part 5 item 75): keys the owner makes and revokes, shown once and kept hashed; work sent with a
// key, posted or kept as a draft; and fetched later with its receipt. The /api/v1 route handlers are called as Next calls them.
import { describe, it, expect, beforeAll } from "vitest";
import { createHash } from "node:crypto";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorForApiKey } from "@/core/api-keys";
import { createKey, revokeKey } from "../acts/keys";
import { keysOf } from "../queries";
import { describeApi } from "../describe";
import { GET as describeRoute } from "@/app/api/v1/route";
import { POST as sendRoute, GET as listRoute } from "@/app/api/v1/work/route";
import { GET as workRoute } from "@/app/api/v1/work/[id]/route";
import { GET as fieldsRoute } from "@/app/api/v1/fields/route";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house", ...(name ? { name } : {}) });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const URL_ = "http://localhost/api/v1/work";
const send = (token: string | null, body: unknown, idem?: string) => sendRoute(new Request(URL_, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...(idem ? { "idempotency-key": idem } : {}) }, body: JSON.stringify(body) }));
const fetchWork = (token: string, id: string) => workRoute(new Request(`${URL_}/${id}`, { headers: { authorization: `Bearer ${token}` } }), { params: Promise.resolve({ id }) });
const WORK = { title: "Translate the menu into Spanish", description: "Two pages", fieldId: "PR", price: "120.50", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10), criteria: ["Every dish translated", "Checked by a native speaker"] };

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("api.createKey and api.revokeKey", () => {
  it("the owner makes a key shown once and kept only as a hash; a manager may not; a revoked key stops working", async () => {
    // @spec Checklist 75 · per-company keys, made and revoked by the owner, shown once
    const me = await company();
    const k = shows(await createKey({ name: "Our planning bot", mayPost: false }, { actor: me.actor })) as { keyId: string; token: string; prefix: string };
    expect(k.token).toMatch(/^pan_[A-Za-z0-9]{40}$/);
    const row = await db().selectFrom("api_keys").selectAll().where("id", "=", k.keyId).executeTakeFirstOrThrow();
    expect(row.hash).toBe(createHash("sha256").update(k.token).digest("hex"));
    expect(JSON.stringify(row)).not.toContain(k.token);
    expect((await keysOf(me.co.id))[0]).toMatchObject({ name: "Our planning bot", prefix: k.prefix, mayPost: false, revokedAt: null });
    // the act's replay never carries the key again
    const replay = await db().selectFrom("events").select("data").where("subject_id", "=", me.co.id).execute();
    expect(JSON.stringify(replay)).not.toContain(k.token);

    const m = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }).execute();
    expect((await createKey({ name: "Mine", mayPost: true }, { actor: await actorFor(m.id, me.co.id, "manager") })).ok).toBe(false);
    expect((await revokeKey({ keyId: k.keyId }, { actor: await actorFor(m.id, me.co.id, "manager") })).ok).toBe(false);

    expect(await actorForApiKey(`Bearer ${k.token}`)).toMatchObject({ keyId: k.keyId, actor: { companyId: me.co.id } });
    expect(await actorForApiKey(`Bearer ${k.token.slice(0, -1)}x`)).toBeNull();
    expect(await actorForApiKey(k.token)).toBeNull(); // not a Bearer header
    expect((await revokeKey({ keyId: k.keyId }, { actor: me.actor })).ok).toBe(true);
    expect(await actorForApiKey(`Bearer ${k.token}`)).toBeNull();
    expect((await send(k.token, WORK)).status).toBe(401);
  });
});

describe("/api/v1", () => {
  it("describes itself without a key, as tools an AI can call", async () => {
    // @spec Checklist 75 · MCP-friendly description
    const r = await describeRoute();
    expect(r.status).toBe(200);
    const d = await r.json() as { tools: { name: string; inputSchema: unknown }[] };
    expect(d.tools.map((t) => t.name)).toEqual(expect.arrayContaining(["pantara_send_work", "pantara_get_work", "pantara_list_work", "pantara_list_fields"]));
    expect(describeApi("https://x.test").tools.find((t) => t.name === "pantara_send_work")!.inputSchema).toMatchObject({ type: "object" });
  });

  it("refuses a request with no key, or a bad body, with a reason in words", async () => {
    // @spec Checklist 75 · authenticated
    expect((await send(null, WORK)).status).toBe(401);
    const me = await company();
    const k = shows(await createKey({ name: "Bot", mayPost: false }, { actor: me.actor })) as { token: string };
    const bad = await send(k.token, { ...WORK, fieldId: "ZZ" });
    expect(bad.status).toBe(422);
    expect(((await bad.json()) as { error: { says: string } }).error.says).toContain("is not a field open for posting");
    expect((await send(k.token, { ...WORK, criteria: [] })).status).toBe(422);
  });

  it("lists no retired field, and refuses work sent to Introductions, which nobody can take", async () => {
    // @spec Checklist 75, design/57 "No picker offers them … a worker cannot pick them" (QA 18 Dec E-API1)
    await db().insertInto("fields").values({ id: "IT", name: "Introductions", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 2, retired_to: "synergy", retired_at: new Date() })
      .onConflict((oc) => oc.column("id").doUpdateSet({ open: true, retired_to: "synergy", retired_at: new Date() })).execute();
    const me = await company();
    const k = shows(await createKey({ name: "Bot", mayPost: false }, { actor: me.actor })) as { token: string };
    const list = await (await fieldsRoute(new Request("http://localhost/api/v1/fields", { headers: { authorization: `Bearer ${k.token}` } }))).json() as { fields: { id: string }[] };
    expect(list.fields.map((f) => f.id)).toContain("PR");
    expect(list.fields.map((f) => f.id)).not.toContain("IT");
    const bad = await send(k.token, { ...WORK, fieldId: "IT" });
    expect(bad.status).toBe(422);
    expect(((await bad.json()) as { error: { says: string } }).error.says).toContain("is not a field open for posting");
  });

  it("a key that may not post keeps the work as a draft for the owner; fetched, it says it waits", async () => {
    // @spec Checklist 75 · post work
    const me = await company();
    const k = shows(await createKey({ name: "Bot", mayPost: false }, { actor: me.actor })) as { token: string; keyId: string };
    const r = await send(k.token, WORK);
    expect(r.status).toBe(201);
    const b = await r.json() as { id: string; state: string; owner: string };
    expect(b.state).toBe("waiting_for_owner");
    const draft = await db().selectFrom("api_work as w").innerJoin("job_drafts as d", "d.id", "w.draft_id").select(["d.company_id", "d.body"]).where("w.id", "=", b.id).executeTakeFirstOrThrow();
    expect(draft.company_id).toBe(me.co.id);
    expect(draft.body).toMatchObject({ title: WORK.title, sentBy: "Bot" });
    const f = await (await fetchWork(k.token, b.id)).json() as { state: string; job: unknown };
    expect(f).toMatchObject({ state: "waiting_for_owner", job: null });
  });

  it("a key that may post puts the work on the Market once, even sent twice; another key cannot read it; finished, it comes back with its receipt", async () => {
    // @spec Checklist 75 · post work and later fetch finished work with its receipt
    const me = await company(), them = await company("Spanish Desk");
    const k = shows(await createKey({ name: "Ops bot", mayPost: true }, { actor: me.actor })) as { token: string };
    const other = shows(await createKey({ name: "Other", mayPost: true }, { actor: them.actor })) as { token: string };
    const r = await send(k.token, WORK, "menu-1");
    expect(r.status).toBe(201);
    const b = await r.json() as { id: string; state: string; job: { code: string } };
    expect(b.state).toBe("posted");
    const again = await (await send(k.token, WORK, "menu-1")).json() as { id: string };
    expect(again.id).toBe(b.id);
    const job = await db().selectFrom("jobs").select(["id", "price", "currency", "company_id"]).where("code", "=", b.job.code).executeTakeFirstOrThrow();
    expect(job).toMatchObject({ price: "12050", currency: "GBP", company_id: me.co.id });
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", me.co.id).execute()).toHaveLength(1);

    expect((await fetchWork(other.token, b.id)).status).toBe(404);
    const list = await (await listRoute(new Request(URL_, { headers: { authorization: `Bearer ${k.token}` } }))).json() as { work: { id: string; state: string }[] };
    expect(list.work).toEqual([expect.objectContaining({ id: b.id, state: "open" })]);

    await db().updateTable("jobs").set({ state: "confirmed", holder_company_id: them.co.id, accepted_at: new Date(Date.now() - 2 * 86400_000), delivered_at: new Date(Date.now() - 86400_000), confirmed_at: new Date() }).where("id", "=", job.id).execute();
    const done = await (await fetchWork(k.token, b.id)).json() as { state: string; receipt: { doneBy: { name: string }; checks: { check: string }[]; url: string } | null };
    expect(done.state).toBe("confirmed");
    expect(done.receipt).toMatchObject({ doneBy: { name: "Spanish Desk" }, url: expect.stringContaining(`/jobs/${b.job.code}/receipt`) });
    expect(done.receipt!.checks.map((c) => c.check)).toEqual(WORK.criteria);
  });
});
