// A turn that drew a card and then failed keeps the card, never "No answer was reached" (QA r6 2026-11-07).
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const who: { actor: unknown } = { actor: null };
const drew: { part: unknown } = { part: { type: "did", act: "studio.decompose", says: "Cut into 4 jobs", ok: true } };
vi.mock("@/core/session", () => ({ viewer: async () => who.actor }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));
vi.mock("@/modules/agent/loop", async (orig) => ({
  ...(await orig<typeof import("@/modules/agent/loop")>()),
  runTurn: async (a: { emit: (e: unknown) => void }) => { a.emit({ type: "part", part: drew.part }); throw new Error("after the card"); },
}));

describe("POST /api/studio/turn after a card", () => {
  it("keeps the drawn part and adds no refusal line", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    who.actor = await actorFor(p.id, co.id, "owner");
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId: null, message: "A cafe in Central London" }) }));
    const stream = await res.text();
    expect(stream).not.toContain("No answer was reached");
    expect(stream).not.toContain("event: refused");
    const kept = await db().selectFrom("assistant_turns as t").innerJoin("assistant_threads as h", "h.id", "t.thread_id").select(["t.parts", "t.body"]).where("h.company_id", "=", co.id).where("t.role", "=", "assistant").executeTakeFirstOrThrow();
    expect(JSON.stringify(kept.parts)).toContain("Cut into 4 jobs");
    expect(kept.body).not.toContain("No answer");
  });
  // @spec QA 16 Dec G · a read line ("Found 1 template that fit") is not an answer: the failure still says so
  it("after only a read line, says no answer was reached", async () => {
    drew.part = { type: "tool", name: "find_template", line: "Found 1 template that fit", rows: 1, sources: [] };
    const { POST } = await import("@/app/api/studio/turn/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    who.actor = await actorFor(p.id, co.id, "owner");
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId: null, message: "A cafe in Central London" }) }));
    await res.text();
    const kept = await db().selectFrom("assistant_turns as t").innerJoin("assistant_threads as h", "h.id", "t.thread_id").select(["t.parts", "t.body"]).where("h.company_id", "=", co.id).where("t.role", "=", "assistant").executeTakeFirstOrThrow();
    expect(JSON.stringify(kept.parts)).toContain("Found 1 template that fit");
    expect(kept.body).toMatch(/No answer was reached|Something failed/);
  });
});
