// @spec QA 16 Dec 5 · design/31 G5: Forget everything is there whenever the business memory holds anything, memory on or off
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

describe("Settings, Studio memory", () => {
  it("offers Forget everything for the business memory alone, and not when nothing is kept", async () => {
    const { MemoryRoom } = await import("@/app/(member)/settings/memory-room");
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const html = async () => renderToStaticMarkup(await MemoryRoom({ actor, tz: "UTC" }));
    expect(await html()).not.toContain("Forget everything");
    await db().insertInto("business_memory").values({ company_id: co.id, kind: "money", value: "£20,000 savings", said: "I have £20k in savings", person_id: p.id }).execute();
    expect(await html()).toContain("Forget everything");
    await db().updateTable("persons").set({ studio_memory: false }).where("id", "=", p.id).execute();
    expect(await html()).toContain("Forget everything");
    const t = await makePerson(); const mate = await actorFor(t.id, co.id, "owner"); // a teammate has none of their own: nothing to forget
    expect(renderToStaticMarkup(await MemoryRoom({ actor: mate, tz: "UTC" }))).not.toContain("Forget everything");
  });
});
