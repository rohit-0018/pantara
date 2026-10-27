import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import With from "@/app/(member)/with/[handle]/page";
import { openTo } from "../acts/access";
import { pair } from "../queries";
import { db } from "@/core/db/client";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) { const p = await makePerson(); const co = await makeCompany(p.id, { name }); return { co, actor: await actorFor(p.id, co.id, "owner") }; }
const open = (handle: string, of: string, actor: Actor | null) => { as.actor = actor; return With({ params: Promise.resolve({ handle }), searchParams: Promise.resolve({ of }) }); };

describe("the pair page is readable by both parties and by nobody else, unless they choose otherwise (SPEC l.424)", () => {
  it("an outsider gets no page, so no concentration warning and no job list, until both sides open it", async () => {
    // @spec §Two companies together · U4
    const a = await company("Pair A"); const b = await company("Pair B"); const out = await company("Outsider");
    await expect(open(b.co.handle, a.co.handle, out.actor)).rejects.toThrow("not found");
    await expect(open(b.co.handle, a.co.handle, null)).rejects.toThrow(/^redirect \/enter/);
    await openTo({ otherCompanyId: b.co.id, audience: "members" }, { actor: a.actor });
    await expect(open(b.co.handle, a.co.handle, out.actor)).rejects.toThrow("not found"); // one side is not both
    await openTo({ otherCompanyId: a.co.id, audience: "members" }, { actor: b.actor });
    expect(await open(b.co.handle, a.co.handle, out.actor)).toBeTruthy();
  });

  it("opened to members, an outsider reads its concentration, and the setting says so to the owner (SPEC l.422 'computed and shown, not hidden'; W3 QA2)", async () => {
    // @spec §Two companies together · U4
    const a = await company("Open A"); const b = await company("Open B"); const out = await company("Open outsider");
    await openTo({ otherCompanyId: b.co.id, audience: "members" }, { actor: a.actor });
    await openTo({ otherCompanyId: a.co.id, audience: "members" }, { actor: b.actor });
    expect(renderToStaticMarkup(await open(b.co.handle, a.co.handle, out.actor))).toContain("Concentration:");
    expect(renderToStaticMarkup(await open(b.co.handle, "", a.actor))).toContain("Once opened, the audience you both chose sees the whole page, its concentration figures included.");
  });

  it("opened to members, an outsider's concentration counts only the jobs it may see, never a private direct job between the two (W3 close-out pair08)", async () => {
    // @spec §Two companies together · 5, U2, U4
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
    const house = async (name: string) => { const p = await makePerson(); const co = await makeCompany(p.id, { name, plan: "house" }); await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute(); return { co, actor: await actorFor(p.id, co.id, "owner") }; };
    const a = await house("Leak A"); const b = await house("Leak B"); const c = await house("Leak C"); const out = await house("Leak outsider");
    const done = async (poster: typeof a, holder: typeof a, price: string, extra: Record<string, unknown> = {}) => {
      const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none" as const, kinds: ["fiat" as const], upfrontPct: 0 }, visibility: "public" as const, ...extra }, { actor: poster.actor }));
      for (const [act, who] of [[accept, holder], [deliver, holder], [confirm, holder], [confirm, poster]] as const) expect((await act({ jobId: j.jobId }, { actor: who.actor })).ok).toBe(true);
    };
    await done(a, b, "1000"); await done(a, c, "1000"); await done(a, b, "7777700", { visibility: "members", inviteCompanyId: b.co.id });
    await openTo({ otherCompanyId: b.co.id, audience: "members" }, { actor: a.actor });
    await openTo({ otherCompanyId: a.co.id, audience: "members" }, { actor: b.actor });
    expect((await pair(a.co.id, b.co.handle, out.actor))!.concentration).toEqual({ mine: 0.5, theirs: 1 });
    expect((await pair(a.co.id, b.co.handle, a.actor))!.concentration.mine).toBeCloseTo(0.999, 3);
    const html = renderToStaticMarkup(await open(b.co.handle, a.co.handle, out.actor));
    expect(html).toContain("Concentration: 50% of");
    expect(html).not.toMatch(/77,777|7,777,700/);
  });
});
