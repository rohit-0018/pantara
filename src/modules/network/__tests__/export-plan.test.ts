import { describe, it, expect, vi } from "vitest";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));

import { GET } from "@/app/(member)/network/export/route";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("export your lists and relationships: Operator and House only (Plans p3)", () => {
  it("refuses Free with the reason and serves the file on Operator", async () => {
    // @spec Plans p3 "Export your lists and relationships"; SPEC §The network · 9
    const p = await makePerson(); const co = await makeCompany(p.id, { name: "Exporter" });
    as.actor = await actorFor(p.id, co.id, "owner");
    const free = await GET();
    expect(free.status).toBe(403);
    expect(await free.text()).toContain("comes with Operator and House");
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", co.id).execute();
    const paid = await GET();
    expect(paid.status).toBe(200);
    expect(paid.headers.get("content-type")).toContain("text/csv");
  });
});
