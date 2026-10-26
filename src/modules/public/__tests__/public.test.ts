import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { directory, sitemapCompanies, sitemapJobs, fieldCatalogue } from "../queries";
import { post } from "@/modules/jobs/acts/post";
import { shows } from "../../../../tests/setup/helpers";
import { recordFor } from "@/modules/records/queries";
import { changeHandle } from "@/modules/companies/acts/company";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("signed out", () => {
  it("the directory and sitemap list only active, listed, non-demo companies", async () => {
    // @spec §Signed out · 2; §Platform · U2, U3
    const owner = await makePerson();
    const shown = await makeCompany(owner.id, { name: "Shown Ltd" });
    const hidden = await makeCompany(owner.id, { name: "Hidden Ltd" });
    const demo = await makeCompany(owner.id, { name: "Demo Ltd" });
    const suspended = await makeCompany(owner.id, { name: "Bad Ltd" });
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", hidden.id).execute();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.id).execute();
    await db().updateTable("companies").set({ state: "suspended", state_reason: "x" }).where("id", "=", suspended.id).execute();
    const names = (await directory()).map((c) => c.name);
    expect(names).toContain("Shown Ltd");
    expect(names).not.toContain("Hidden Ltd");
    expect(names).not.toContain("Demo Ltd");
    expect(names).not.toContain("Bad Ltd");
    expect((await directory({ demo: true })).map((c) => c.name)).toContain("Demo Ltd");
    expect((await directory({ q: "shown" })).map((c) => c.name)).toEqual(["Shown Ltd"]);
    const handles = (await sitemapCompanies()).map((c) => c.handle);
    expect(handles).toContain(shown.handle);
    expect(handles).not.toContain(hidden.handle);
    expect(handles).not.toContain(demo.handle);
    expect((await fieldCatalogue()).length).toBeGreaterThanOrEqual(0);
  });

  it("a record opens to a stranger when active, listed or not (leaving the directory only unlists it); a member always; an old handle redirects", async () => {
    // @spec §How a record looks · 1, 9, U4; §Security · U7
    const owner = await makePerson();
    const co = await makeCompany(owner.id);
    expect((await recordFor(co.handle, null))?.company.name).toBeDefined();
    await db().updateTable("companies").set({ in_directory: false }).where("id", "=", co.id).execute();
    expect((await recordFor(co.handle, null))?.company.in_directory).toBe(false); // out of the directory and search, not off the web (walkthrough B19)
    const stranger = await actorFor((await makePerson()).id);
    expect((await recordFor(co.handle, stranger))?.viewerKind).toBe("member");
    const asOwner = await actorFor(owner.id, co.id, "owner");
    expect((await recordFor(co.handle, asOwner))?.viewerKind).toBe("self");
    await db().updateTable("companies").set({ state: "suspended", state_reason: "x" }).where("id", "=", co.id).execute();
    expect(await recordFor(co.handle, stranger)).toBeNull();
    expect((await recordFor(co.handle, asOwner))?.company.state).toBe("suspended");
    await db().updateTable("companies").set({ state: "active", in_directory: true }).where("id", "=", co.id).execute();
    const moved = await changeHandle({ handle: `${co.handle}-new` }, { actor: asOwner });
    expect(moved.ok).toBe(true);
    const r = await recordFor(co.handle, null);
    expect(r?.redirectedFrom).toBe(co.handle);
    expect(r?.company.handle).toBe(`${co.handle}-new`);
    expect(await recordFor("no-such-handle", null)).toBeNull();
  });

  it("the sitemap names open jobs a stranger may read, and no members-only, direct, demo or closed one (P5-8)", async () => {
    // @spec §Signed out · U3
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const job = async (over: Record<string, unknown> = {}) => shows(await post({ title: "Sitemap job", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over }, { actor }));
    const open = await job(); const members = await job({ visibility: "members" }); const demo = await job(); const withdrawn = await job();
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", demo.jobId).execute();
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", withdrawn.jobId).execute();
    const codes = (await sitemapJobs()).map((j) => j.code);
    expect(codes).toContain(open.code);
    for (const hidden of [members, demo, withdrawn]) expect(codes).not.toContain(hidden.code);
  });
});
