// Turns that outlive the tab (design/31 G8): the browser leaving does not stop a Studio turn, which runs to its end and is kept; the
// member's Stop does, for their own conversation only.
import { describe, it, expect, vi, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { isRunning } from "@/core/agent/running";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", () => ({ viewer: async () => who.actor }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));
afterEach(() => setEngineForTests(null));

const until = async (f: () => boolean | Promise<boolean>) => { for (let i = 0; i < 200 && !(await f()); i++) await new Promise((r) => setTimeout(r, 10)); };

describe("a Studio turn", () => {
  it("runs to its end and is kept after the tab closes; Stop ends it, only for its own person", async () => {
    const { POST } = await import("@/app/api/studio/turn/route");
    const { POST: STOP } = await import("@/app/api/studio/turn/stop/route");
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner"); who.actor = actor;
    let release!: () => void; const gate = new Promise<void>((r) => { release = r; });
    setEngineForTests({ ...rulesEngine, name: "claude", converse: async (req: ConverseRequest) => { await gate; req.onText("Here is the whole answer."); return { outcome: "answered", text: "Here is the whole answer." }; } });
    // @spec design/31 G8
    const tab = new AbortController();
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", signal: tab.signal, body: JSON.stringify({ message: "write me a long plan" }) }));
    const reader = res.body!.getReader();
    const first = new TextDecoder().decode((await reader.read()).value);
    const threadId = /"threadId":"([0-9a-f-]{36})"/.exec(first)![1]!;
    tab.abort(); await reader.cancel().catch(() => {}); // the member closed the tab
    expect(isRunning(threadId)).toBe(true);
    // the tab comes back and follows the turn from its start (turn/resume); another person cannot
    const { GET: RESUME } = await import("@/app/api/studio/turn/resume/route");
    const q0 = await makePerson(); who.actor = await actorFor(q0.id, (await makeCompany(q0.id)).id, "owner");
    expect((await RESUME(new Request(`http://x/api/studio/turn/resume?threadId=${threadId}`))).status).toBe(204);
    who.actor = actor;
    const back = await RESUME(new Request(`http://x/api/studio/turn/resume?threadId=${threadId}`));
    expect(back.status).toBe(200);
    const followed = back.text();
    release();
    expect(await followed).toMatch(/event: thread[\s\S]*event: text\ndata: \{"delta":"Here is the whole answer\."\}[\s\S]*event: done/);
    await until(async () => (await db().selectFrom("assistant_turns").select("id").where("thread_id", "=", threadId).where("role", "=", "assistant").execute()).length > 0);
    const kept = await db().selectFrom("assistant_turns").select("body").where("thread_id", "=", threadId).where("role", "=", "assistant").execute();
    expect(kept).toEqual([{ body: "Here is the whole answer." }]);
    expect(isRunning(threadId)).toBe(false);

    // Stop: the next turn waits until it is stopped; another person's Stop does nothing
    setEngineForTests({ ...rulesEngine, name: "claude", converse: async (req: ConverseRequest) => {
      req.onText("Part of it");
      await new Promise<void>((r) => req.signal?.addEventListener("abort", () => r()));
      return { outcome: "answered", text: "Part of it" };
    } });
    const res2 = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId, message: "and another" }) }));
    const body2 = res2.text();
    await until(() => isRunning(threadId));
    const q = await makePerson(); who.actor = await actorFor(q.id, (await makeCompany(q.id)).id, "owner");
    expect(await (await STOP(new Request("http://x/api/studio/turn/stop", { method: "POST", body: JSON.stringify({ threadId }) }))).json()).toEqual({ ok: false });
    expect(isRunning(threadId)).toBe(true);
    who.actor = actor;
    expect(await (await STOP(new Request("http://x/api/studio/turn/stop", { method: "POST", body: JSON.stringify({ threadId }) }))).json()).toEqual({ ok: true });
    expect(await body2).toContain("Part of it");
    expect(isRunning(threadId)).toBe(false);
  });
});
