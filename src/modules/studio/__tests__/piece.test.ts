// One piece asked for on its own (client call 2026-11-21, 01:30:55): a one-row plan set to Pantara AI, never a cut.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { db } from "@/core/db/client";
import { makePiece } from "../acts/piece";
import { aiRowOf } from "../ai-work";
import { quotePiece, PIECE_UNPRICED } from "@/modules/agent/loop";
import { say } from "@/modules/agent/acts/say";
import type { Part } from "@/core/agent/turns";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

// an engine that makes work, so the free check runs without a model key (CI has none)
const WORKS: DecisionEngine = { name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; }, async work() { return { outcome: "answered", title: "Mark", body: "A mark.", svg: null, sources: [] }; } };
afterEach(() => setEngineForTests(null));

describe("studio.makePiece", () => {
  it("saves the branding as one row Pantara AI makes, with no price, and refuses a fit-out", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const out = await makePiece({ title: "Brand identity for a dog meme coin", what: "Logo, palette and type" }, { actor });
    expect(out).toMatchObject({ ok: true });
    const planId = (out as { shows: { planId: string } }).shows.planId;
    const plan = await db().selectFrom("studio_plans").select(["rows", "path"]).where("id", "=", planId).executeTakeFirstOrThrow();
    expect(plan.path).toBe("piece");
    expect(plan.rows).toHaveLength(1);
    expect(plan.rows).toMatchObject([{ seq: 1, by: "ai", price: null, fieldId: "DS" }]);
    expect(aiRowOf(plan.rows, 1)).toMatchObject({ by: "ai", ai: { kind: "brand identity", mode: "full" } });
    expect(await makePiece({ title: "Cafe fit-out in Clapham" }, { actor })).toMatchObject({ ok: false, code: "not-ai" });
  });

  it("a made piece is quoted at once: its credits card is drawn, with no 'not priced' line (review 2026-11-23; one tap, user 2026-11-25)", async () => {
    setEngineForTests(WORKS);
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const out = await makePiece({ title: "Brand identity for a dog meme coin", what: "Logo, palette and type" }, { actor });
    const shows = (out as { shows: { planId: string } }).shows;
    const t = await say({ threadId: null, message: "make the branding" }, { actor });
    const threadId = (t as { shows: { threadId: string } }).shows.threadId;
    const parts: Part[] = [];
    const said = await quotePiece(shows, "make the branding", { actor, threadId, memberSaid: ["make the branding"] } as never, (x) => parts.push(x));
    expect(parts.map((x) => x.type)).toEqual(["proposal"]);
    expect(said).not.toContain(PIECE_UNPRICED);
  });

  it("a piece its free check could not price still says so in a plain line, never silence", async () => {
    const parts: Part[] = [];
    expect(await quotePiece({}, "make it", {} as never, (p) => parts.push(p))).toBe(PIECE_UNPRICED);
    expect(parts).toEqual([{ type: "text", text: PIECE_UNPRICED }]);
  });
});
