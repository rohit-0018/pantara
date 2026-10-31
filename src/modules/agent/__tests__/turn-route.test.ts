// A turn in a conversation whose project is out of reach is refused, not run unscoped (design/29 §Projects).
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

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
});
