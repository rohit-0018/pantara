import { describe, it, expect, vi } from "vitest";
import { createElement, isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import Wire from "@/app/(member)/wire/(list)/page";
import Post, { generateMetadata } from "@/app/(member)/wire/[id]/page";
import { WirePost } from "../ui/wire/WirePost";
import { Composer } from "../ui/wire/Composer";
import { post, reply, remove, quote } from "../acts/feed";
import { wireExtras, lensCounts } from "../wire-queries";
import { feed } from "../queries";
import { renderToStaticMarkup } from "react-dom/server";
import { post as postJob, edit as editJob } from "@/modules/jobs/acts/post";
import { isPublic } from "@/core/public-routes";
import { openSession, actorForToken } from "@/core/session";
import { setMemberState } from "@/modules/admin/acts/members";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: Record<string, unknown> & { children?: ReactNode } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the Wire signed out (Scope p8 'a public feed'; Spec l.365; Q24)", () => {
  it("is a public route: the list and a post", () => {
    expect(isPublic("/wire")).toBe(true);
    expect(isPublic(`/wire/${crypto.randomUUID()}`)).toBe(true);
  });

  it("the list reads signed out: posts drawn, no composer, a way to sign in; a members-only job it carries draws no card", async () => {
    // @spec §The feed · 1, U3
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const a = await company("Public wire");
    const j = shows(await postJob({ title: "Members only work", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: a.actor }));
    const open = shows(await post({ body: "Open to anyone reading" }, { actor: a.actor })) as { postId: string };
    const carried = shows(await post({ body: "This one carries a members job", jobId: j.jobId }, { actor: a.actor })) as { postId: string };
    expect((await editJob({ jobId: j.jobId, visibility: "members" }, { actor: a.actor })).ok).toBe(true);
    as.actor = null;
    const els = walk(await Wire({ searchParams: Promise.resolve({}) }));
    const posts = els.filter((e) => e.type === WirePost).map((e) => e.props.p as { id: string; job_id: string | null; job_title: string | null; person_name: string | null });
    expect(posts.map((p) => p.id)).toEqual(expect.arrayContaining([open.postId, carried.postId]));
    expect(posts.find((p) => p.id === carried.postId)).toMatchObject({ job_id: null, job_title: null, person_name: null });
    expect(els.some((e) => e.type === Composer)).toBe(false);
    expect(els.some((e) => e.props.href === "/enter?to=%2Fwire")).toBe(true);
  });

  it("a post reads signed out with its replies; Replies counts the live ones, not a removed reply's note (Q29); its link previews", async () => {
    // @spec §The feed · 2, U2
    const a = await company("Thread owner"); const b = await company("Thread replier");
    const root = shows(await post({ body: "Who has shipped an indexer?" }, { actor: a.actor })) as { postId: string };
    const kept = shows(await reply({ parentId: root.postId, body: "We have." }, { actor: b.actor })) as { postId: string };
    const gone = shows(await reply({ parentId: root.postId, body: "Wrong thread." }, { actor: b.actor })) as { postId: string };
    expect((await remove({ postId: gone.postId }, { actor: b.actor })).ok).toBe(true);
    as.actor = null;
    const els = walk(await Post({ params: Promise.resolve({ id: root.postId }) }));
    expect(els.find((e) => e.props.title === "Replies")!.props.count).toBe(1);
    expect(els.filter((e) => e.type === WirePost).map((e) => (e.props.p as { id: string }).id)).toEqual([root.postId, kept.postId, gone.postId]);
    expect(els.some((e) => e.props.href === `/enter?to=${encodeURIComponent(`/wire/${root.postId}`)}`)).toBe(true);
    as.actor = a.actor;
    expect(walk(await Post({ params: Promise.resolve({ id: root.postId }) })).find((e) => e.props.title === "Replies")!.props.count).toBe(1);
    const meta = await generateMetadata({ params: Promise.resolve({ id: root.postId }) });
    expect(meta).toMatchObject({ title: "Thread owner: Who has shipped an indexer? · Wire", description: "Who has shipped an indexer?", openGraph: { type: "article" } });
  });
  it("signed out or signed in from elsewhere, a company that is not active reads nowhere: not its posts, its replies or its post page; operators still read it", async () => {
    // @spec §The feed · 1, U3
    const a = await company("Wire active"); const s = await company("Wire suspended");
    const op = await actorFor((await makePerson({ operator: true })).id);
    const root = shows(await post({ body: "Anyone audited a bridge?" }, { actor: a.actor })) as { postId: string };
    const theirs = shows(await post({ body: "Said before the suspension" }, { actor: s.actor })) as { postId: string };
    const answer = shows(await reply({ parentId: root.postId, body: "We did, last spring." }, { actor: s.actor })) as { postId: string };
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", s.co.id).execute();
    for (const reader of [null, a.actor]) {
      as.actor = reader;
      const listed = walk(await Wire({ searchParams: Promise.resolve({}) })).filter((e) => e.type === WirePost).map((e) => (e.props.p as { id: string }).id);
      expect(listed).toContain(root.postId);
      expect(listed).not.toContain(theirs.postId);
      await expect(Post({ params: Promise.resolve({ id: theirs.postId }) })).rejects.toThrow("not found");
      const thread = walk(await Post({ params: Promise.resolve({ id: root.postId }) })).filter((e) => e.type === WirePost).map((e) => (e.props.p as { id: string }).id);
      expect(thread).toEqual([root.postId]);
      expect((await wireExtras([{ id: root.postId, job_id: null }], reader)).replies.get(root.postId) ?? []).toEqual([]);
    }
    for (const reader of [op]) {
      as.actor = reader;
      const seen = (await wireExtras([{ id: root.postId, job_id: null }], reader)).replies.get(root.postId)!;
      expect(seen.map((r) => r.id)).toEqual([answer.postId]);
      expect(seen[0]).not.toHaveProperty("person_name"); // no person's name in the peek, signed in or out (Spec l.365)
      expect(walk(await Post({ params: Promise.resolve({ id: theirs.postId }) })).some((e) => e.type === WirePost)).toBe(true);
    }
  });
  it("a suspended company's people, signed in without a company, read the public Wire: their own posts hidden like any stranger's", async () => {
    // @spec §The feed · 1, U3
    const s = await company("Wire self-suspended");
    const op = await actorFor((await makePerson({ operator: true })).id);
    const theirs = shows(await post({ body: "Ours, before the suspension" }, { actor: s.actor })) as { postId: string };
    const { token } = await db().transaction().execute((t) => openSession(t, s.p.id, s.co.id, { ua: "test", ip: null, country: null }));
    shows(await setMemberState({ companyId: s.co.id, state: "suspended", reason: "Fake invoices reported twice" }, { actor: op }));
    as.actor = await actorForToken(token);
    expect(as.actor).toMatchObject({ personId: s.p.id, companyId: null });
    expect(walk(await Wire({ searchParams: Promise.resolve({}) })).filter((e) => e.type === WirePost).map((e) => (e.props.p as { id: string }).id)).not.toContain(theirs.postId);
    await expect(Post({ params: Promise.resolve({ id: theirs.postId }) })).rejects.toThrow("not found");
  });
  it("signed out or signed in from elsewhere, a quote of a not-active company reads as not public, the lens counts and See more's count of replies only what the reader can see", async () => {
    // @spec §The feed · 1, 2, U3
    const topic = `na${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const a = await company("Quote keeper"); const s = await company("Quote gone");
    const theirs = shows(await post({ body: "Words from the suspended", topic }, { actor: s.actor })) as { postId: string };
    const q = shows(await quote({ quoteOfId: theirs.postId, body: "Quoting them" }, { actor: a.actor })) as { postId: string };
    await db().updateTable("posts").set({ topic }).where("id", "=", q.postId).execute();
    const root = shows(await post({ body: "Three of us answered", topic }, { actor: a.actor })) as { postId: string };
    shows(await reply({ parentId: root.postId, body: "First, then suspended" }, { actor: s.actor }));
    for (const b of ["One", "Two", "Three"]) shows(await reply({ parentId: root.postId, body: b }, { actor: a.actor }));
    const op = await actorFor((await makePerson({ operator: true })).id);
    const before = await Promise.all([null, a.actor, s.actor, op].map((r) => lensCounts(r)));
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", s.co.id).execute();
    expect((await lensCounts(null)).everything).toBe(before[0]!.everything - 1); // their own post no longer counts for a stranger
    expect((await lensCounts(a.actor)).everything).toBe(before[1]!.everything - 1);
    expect((await lensCounts(s.actor)).everything).toBe(before[2]!.everything);
    expect((await lensCounts(op)).everything).toBe(before[3]!.everything);
    for (const reader of [null, a.actor]) {
      const rows = await feed({ kind: "topic", topic }, reader);
      const { replies } = await wireExtras(rows, reader);
      const html = (id: string) => { const p = rows.find((x) => x.id === id)!; return renderToStaticMarkup(createElement(WirePost, { p, actor: reader, replies: replies.get(id) ?? [], served: Date.now() })); };
      expect(rows.find((x) => x.id === q.postId)).toMatchObject({ quote_body: null, quote_company: null, quote_handle: null });
      expect(html(q.postId)).toContain("a post that is not public");
      expect(html(q.postId)).not.toContain("Words from the suspended");
      expect(html(root.postId)).toMatch(/>See more<span[^>]*>· 1 more reply</); // three visible, two drawn: the suspended one is not counted
    }
    for (const reader of [s.actor, op]) {
      const rows = await feed({ kind: "topic", topic }, reader);
      expect(rows.find((x) => x.id === q.postId)).toMatchObject({ quote_body: "Words from the suspended", quote_company: "Quote gone" });
      expect(rows.find((x) => x.id === root.postId)!.reply_count).toBe(4);
    }
  });
});

describe("a comment under a post wears its company's badges (user 2026-11-27: \"why the comments don't have the premium logo\")", () => {
  it("a House company's reply carries its crown on the list, as its posts do; no score or delivered count beside any name", async () => {
    // @spec §The feed (user 2026-11-27)
    const topic = `bg${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const a = await company("Badge poster"); const h = await company("Badge House");
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", h.co.id).execute();
    const root = shows(await post({ body: "Who has a crown?", topic }, { actor: a.actor })) as { postId: string };
    shows(await reply({ parentId: root.postId, body: "We do." }, { actor: h.actor }));
    const rows = await feed({ kind: "topic", topic }, a.actor);
    const { replies } = await wireExtras(rows, a.actor);
    expect(replies.get(root.postId)![0]!.badges.plan?.code).toBe("house");
    const html = renderToStaticMarkup(createElement(WirePost, { p: rows.find((x) => x.id === root.postId)!, actor: a.actor, replies: replies.get(root.postId) ?? [], served: Date.now() }));
    expect(html).toContain("On the House plan");
    expect(html).not.toMatch(/Score <b|\d delivered/);
  });
});

describe("a quote leaves its mark on the post it quotes (user 2026-11-27: \"like stays but quoting doesn't say I've quoted it\")", () => {
  it("the quoting company sees the post as quoted, green with its count; another reader sees the count only", async () => {
    // @spec §The feed (user 2026-11-27)
    const topic = `qt${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const a = await company("Quoted poster"); const b = await company("Quoting company");
    const root = shows(await post({ body: "Quote me.", topic }, { actor: a.actor })) as { postId: string };
    const mineQ = shows(await quote({ quoteOfId: root.postId, body: "Quoted it." }, { actor: b.actor })) as { postId: string };
    const html = async (reader: typeof a.actor) => {
      const rows = await feed({ kind: "topic", topic }, reader);
      const r = rows.find((x) => x.id === root.postId)!;
      return { r, html: renderToStaticMarkup(createElement(WirePost, { p: r, actor: reader, quiet: true, served: Date.now() })) };
    };
    const byB = await html(b.actor);
    expect([byB.r.quoted, byB.r.quote_count, byB.r.my_quote_id]).toEqual([true, 1, mineQ.postId]);
    expect(byB.html).toMatch(/aria-label="Undo quote · 1"/);
    expect(byB.html).toContain(`name="postId" value="${mineQ.postId}"`);
    expect(byB.html).not.toContain('name="quoteOfId"'); // quoted already: no box asks for words again
    expect(byB.html).toMatch(/class="wl wl-on wq"/); // the green arrows are the undo, a press away (user 2026-11-27)
    const byA = await html(a.actor);
    expect([byA.r.quoted, byA.r.quote_count, byA.r.my_quote_id]).toEqual([false, 1, null]);
    expect(byA.html).not.toContain("Undo quote");
    expect(byA.html).not.toContain("wa-on");
  });
});

describe("the quoted post in a quote says who and when (user 2026-11-27: \"missing the time and premium sign\")", () => {
  it("the quoted company's crown and how long ago the quoted post was written show in the quote's card", async () => {
    // @spec §The feed (user 2026-11-27)
    const topic = `qc${crypto.randomUUID().slice(0, 6).replace(/-/g, "")}`;
    const a = await company("Crowned poster"); const b = await company("Plain quoter");
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", a.co.id).execute();
    const root = shows(await post({ body: "Worth quoting.", topic }, { actor: a.actor })) as { postId: string };
    const q = shows(await quote({ quoteOfId: root.postId, body: "Agreed." }, { actor: b.actor })) as { postId: string };
    await db().updateTable("posts").set({ topic }).where("id", "=", q.postId).execute(); // a quote carries no topic of its own
    const rows = await feed({ kind: "topic", topic }, b.actor);
    const row = rows.find((x) => x.id === q.postId)!;
    expect([row.quote_plan, !!row.quote_at]).toEqual(["house", true]);
    const html = renderToStaticMarkup(createElement(WirePost, { p: row, actor: b.actor, quiet: true, served: Date.now() }));
    const at = html.indexOf("wire-quote"); const card = html.slice(at, html.indexOf("</a>", at));
    expect(card).toContain("On the House plan");
    expect(card).toMatch(/<time dateTime="[^"]+"[^>]*>now<\/time>/);
  });
});
