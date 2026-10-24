import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { post } from "../acts/post";
import { accept } from "../acts/accept";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

let who: Actor | null = null;
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => who }));
const { GET } = await import("@/app/(member)/work/export/route");

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = async (actor: Actor, title: string) => shows(await post({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
const csv = async (q: string) => (await (await GET(new Request(`http://x/work/export?${q}`))).text()).trim().split("\n").slice(1).map((l) => l.split(",")[1]);

describe("the work export holds the rows the page shows (walkthrough 2026-10-24 W3)", () => {
  it("keeps to the side and band the page is on, under its filters", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const me = await company(), them = await company();
    await job(me.actor, "Posted open");
    const mineTaken = await job(me.actor, "Posted taken"), theirs = await job(them.actor, "Held by me");
    shows(await accept({ jobId: mineTaken.jobId }, { actor: them.actor })); shows(await accept({ jobId: theirs.jobId }, { actor: me.actor }));
    who = me.actor;
    expect((await csv("")).sort()).toEqual(['"Held by me"', '"Posted open"', '"Posted taken"']);
    expect((await csv("side=issued")).sort()).toEqual(['"Posted open"', '"Posted taken"']);
    expect(await csv("side=issued&state=accepted")).toEqual(['"Posted taken"']);
    expect(await csv("side=held")).toEqual(['"Held by me"']);
    expect(await csv("side=issued&band=week")).toEqual([]);
    expect((await csv("side=issued&band=later")).sort()).toEqual(['"Posted open"', '"Posted taken"']);
  });
});
