// A piece shared by link only when the company says so (owner 2026-11-28, "like Claude's artifacts"): private until shared; public at
// /p/<handle>/<id> while shared; stopping closes the link, and sharing again makes a new one.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { shareWork, unshareWork } from "../acts/share";
import { sharedWork } from "../ai-queries";
import { GET as siteGet } from "@/app/(public)/p/[handle]/[id]/site/route";
import { PREVIEW_PATH } from "@/core/engine/html";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function company(name: string) { const p = await makePerson(); const co = await makeCompany(p.id, { name }); await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute(); return { co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("sharing a piece", () => {
  it("is private until shared, public while shared, closed the moment sharing stops; another company and an unfinished piece are refused", async () => {
    // @spec owner 2026-11-28 · shareable links, private by default
    const a = await company("Toy Co"); const b = await company("Other Co");
    const handle = (await db().selectFrom("companies").select("handle").where("id", "=", a.co.id).executeTakeFirstOrThrow()).handle;
    const plan = uuidv7(); const work = uuidv7(); const running = uuidv7();
    await db().insertInto("studio_plans").values({ id: plan, company_id: a.co.id, person_id: a.actor.personId, objective: "A toy shop website", state: "draft", rows: "[]" }).execute();
    await db().insertInto("studio_ai_works").values([
      { id: work, company_id: a.co.id, person_id: a.actor.personId, plan_id: plan, seq: 1, kind: "site", title: "Toy shop website", state: "done", credits: 25, body: "# Toy shop website\\n\\nA bright page.", html: "<!doctype html><title>Toys</title><h1>Toys</h1>", version: 1 },
      { id: running, company_id: a.co.id, person_id: a.actor.personId, plan_id: plan, seq: 1, kind: "site", title: "Toy shop website", state: "running", credits: 25, version: 2 },
    ] as never).execute();
    expect(await sharedWork(handle, "AAAAAAAAAAAA")).toBeNull();
    expect(await shareWork({ workId: running }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-done" });
    expect(await shareWork({ workId: work }, { actor: b.actor })).toMatchObject({ ok: false, code: "not-found" });
    const first = await shareWork({ workId: work }, { actor: a.actor }) as { ok: true; href: string };
    expect(first).toMatchObject({ ok: true, href: expect.stringMatching(new RegExp(`^/p/${handle}/[A-Za-z0-9]{12}$`)) });
    const id1 = first.href.split("/").pop()!;
    expect(await sharedWork(handle, id1)).toMatchObject({ title: "Toy shop website", company: "Toy Co" });
    expect(await sharedWork("other-handle", id1)).toBeNull(); // the handle must match too
    const site = await siteGet(new Request("http://x"), { params: Promise.resolve({ handle, id: id1 }) });
    expect(site.status).toBe(200); expect(await site.text()).toContain("<h1>Toys</h1>");
    expect(site.headers.get("content-security-policy")).toBeTruthy();
    expect(PREVIEW_PATH.test(`/p/${handle}/${id1}/site`)).toBe(true);
    await unshareWork({ workId: work }, { actor: a.actor });
    expect(await sharedWork(handle, id1)).toBeNull();
    expect((await siteGet(new Request("http://x"), { params: Promise.resolve({ handle, id: id1 }) })).status).toBe(404);
    const again = await shareWork({ workId: work }, { actor: a.actor }) as { ok: true; href: string };
    expect(again.href).not.toBe(first.href); // a new share is a new link
  });
});
