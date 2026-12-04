import { describe, it, expect, vi } from "vitest";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));

import { GET } from "@/app/api/peek/route";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const ask = (c: string) => GET(new Request(`http://x/api/peek?c=${c}`));

describe("/api/peek: the Wire card's followers and mutuals, only for a company the reader could see", () => {
  it("answers for an active company, 404 for a suspended one or an id that names nothing, 400 for a non-id", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Peek target" });
    const r = await makePerson(); const rc = await makeCompany(r.id, { name: "Peek reader" });
    as.actor = await actorFor(r.id, rc.id, "owner");
    const ok = await ask(co.id);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ ok: true, followers: 0, mutuals: { count: 0, names: [] } });
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", co.id).execute();
    expect((await ask(co.id)).status).toBe(404);
    as.actor = null;
    expect((await ask(co.id)).status).toBe(404);
    expect((await ask(crypto.randomUUID())).status).toBe(404);
    expect((await ask("not-an-id")).status).toBe(400);
  });

  it("a suspended company still reads its own card", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Peek self" });
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", co.id).execute();
    as.actor = await actorFor(p.id, co.id, "owner");
    const res = await ask(co.id);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, mutuals: null });
  });
});
