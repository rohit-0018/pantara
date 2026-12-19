// Synergy on screen (design/59): a link says what it is, which way it runs, its three reasons and who sees it, with its one-tap actions;
// the panel after adding someone shows both ways; adding takes a handle or a name with an email or link, beside your own code.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/app/_actions/synergy", () => ({ addSomeoneAction: async () => null, removeAddedAction: async () => null, markLinkAction: async () => null, revealLinkAction: async () => null, introduceAction: async () => null, addToPlanAction: async () => null }));
vi.mock("@/app/_actions/jobs", () => ({ inviteAction: async () => null }));
vi.mock("@/app/_actions/network", () => ({ askIntroductionAction: async () => null }));
vi.mock("@/ui/ActForm", () => ({ ActForm: ({ submit, children, gate }: { submit: string; children: React.ReactNode; gate?: { ok: boolean; why?: string } }) => (gate && !gate.ok ? <p>{gate.why}</p> : <form><button>{submit}</button>{children}</form>) }));

import { LinkCard, seenBy } from "../ui/LinkCard";
import { Together, tiesOf } from "../ui/Together";
import { AddSomeone } from "../ui/AddSomeone";
import { Helpers, helpersLine } from "../ui/Helpers";
import type { LinkView, Connection } from "../queries";

const ok = { ok: true } as const;
const link = (o: Partial<LinkView> = {}): LinkView => ({
  id: "0192a000-0000-7000-8000-000000000001", key: "skills:a:b", kind: "skills", role: null, strength: 72, mutual: false, known: true, way: "they_help",
  reasons: [{ factor: "skills", says: "They work in Design, which your open job needs" }, { factor: "known", says: "You have worked together" }, { factor: "shared_city", says: "Both in Leeds" }, { factor: "shared_field", says: "A fourth reason" }],
  other: { id: "0192a000-0000-7000-8000-0000000000aa", name: "Oak Studio", handle: "oak-studio" }, third: null, people: { from: null, to: null }, fieldId: "GD", industryId: null,
  privateMine: false, revealed: false, ledTo: [], firstSeen: new Date("2026-12-01"), mark: null, title: "Oak Studio could help you", says: "They work in Design", ...o,
});
const targets = { jobs: [{ id: "0192a000-0000-7000-8000-0000000000j1", code: "J-1", title: "A logo" }], rows: [{ planId: "0192a000-0000-7000-8000-0000000000p1", seq: 2, title: "Launch: a logo" }] };
const plain = (html: string) => expect(html).not.toMatch(/\b(LLM|model|prompt|undefined|null|NaN)\b/);

describe("a link", () => {
  // @spec Checklist 92 · each link states direction, its top 3 reasons in plain words, and strength
  it("says which way it runs, its three strongest reasons and its strength, with the one-tap actions", () => {
    const html = renderToStaticMarkup(<LinkCard link={link()} targets={targets} gate={ok} outside={[{ label: "Search the web", href: "https://duckduckgo.com/?q=Design" }]} />);
    expect(html).toContain(">Skills<"); expect(html).toContain("They help you");
    expect(html).toContain("Oak Studio could help you");
    expect(html).toContain("They work in Design, which your open job needs");
    expect(html).not.toContain("A fourth reason");
    expect(html).toContain('aria-label="Strong, 72 out of 100"');
    expect(html).toContain("You and them");
    for (const a of ["Invite to a job", "Add to a plan", "Useful", "Not useful", "Message"]) expect(html).toContain(a);
    expect(html.match(/data-open="true"/g)).toBeNull(); // every form waits shut until its button is pressed
    expect(html.match(/ inert=""/g)).toHaveLength(3);
    expect(html).toContain('href="/inbox?with=oak-studio"');
    expect(html).toContain("Outside Pantara");
    plain(html);
  });

  // @spec Checklist 95.2 · per-line who sees it; a private link is the owner's to reveal
  it("a private link says only you see it, and offers to show it", () => {
    const html = renderToStaticMarkup(<LinkCard link={link({ privateMine: true })} gate={ok} />);
    expect(html).toContain("Only you");
    expect(html).toContain("Show them");
    expect(seenBy({ privateMine: false, kind: "intro" })).toBe("Only you");
  });

  // @spec Checklist 91 · introductions: two people you know who should meet; someone who can introduce you
  it("an introduction offers to introduce them; a route through someone offers to ask them", () => {
    const intro = renderToStaticMarkup(<LinkCard link={link({ kind: "intro", way: "intro", third: { id: "x", name: "Fern Bakery", handle: "fern" }, title: "Oak Studio and Fern Bakery should meet" })} gate={ok} />);
    expect(intro).toContain("Introduce them");
    expect(intro).not.toContain("Invite to a job");
    const via = renderToStaticMarkup(<LinkCard link={link({ kind: "intro", way: "via", third: { id: "y", name: "Ash Ltd", handle: "ash" }, title: "Ash Ltd can introduce you to Oak Studio" })} gate={ok} />);
    expect(via).toContain("Ask Ash Ltd to introduce you");
  });

  it("a reader who may not act reads why, not the forms", () => {
    const html = renderToStaticMarkup(<LinkCard link={link()} targets={targets} gate={{ ok: false, why: "Viewers read; an owner or manager acts." }} />);
    expect(html).toContain("Viewers read; an owner or manager acts.");
    expect(html.match(/Viewers read; an owner or manager acts\./g)).toHaveLength(1); // once a card, not once a form
    expect(html).not.toContain("Invite to a job");
  });
});

describe("how you're connected", () => {
  const tie: Connection = { worked: 2, vouched: true, recommended: true, societies: [{ name: "Leeds Makers", slug: "leeds" }], added: { metAt: "a trade fair", at: new Date("2026-12-01") }, theyAdded: false, mutual: 3, hidden: false };

  // @spec Checklist 93.1, 93.2 · what you could do together, both ways, right after adding; on every profile
  it("lists the ties and the links both ways, with the met-at note for the one who added", () => {
    const html = renderToStaticMarkup(<Together other={link().other} connection={tie} links={[link(), link({ id: "0192a000-0000-7000-8000-000000000002", way: "you_help", title: "You could help Oak Studio" })]} targets={targets} gate={ok} addedId="0192a000-0000-7000-8000-0000000000ad" />);
    expect(html).toContain("How you&#x27;re connected, and how you could help each other");
    expect(html).toContain("You have finished 2 jobs together.");
    expect(html).toContain("One of you recommends the other.");
    expect(html).toContain("You met at a trade fair");
    expect(html).toContain("They help you");
    expect(html).toContain("You help them");
    expect(html).toContain("Take them off your list");
    plain(html);
  });
  it("offers to add them when you have not, and says so when the other side hides its connections", () => {
    expect(tiesOf({ ...tie, added: null, hidden: true }, "Oak Studio")).toContain("Oak Studio keeps its other connections private, so only what is between the two of you shows.");
    const html = renderToStaticMarkup(<Together other={link().other} person={{ id: "p", name: "Ada" }} connection={{ ...tie, added: null }} links={[]} gate={ok} compact />);
    expect(html).toContain("Add Ada");
    expect(html).toContain("No links between you yet");
  });
});

describe("adding someone", () => {
  // @spec Checklist 93.1 · one tap or QR on Pantara; name, email or link otherwise; a met-at note
  it("takes a handle, or a name with an email or a link, and shows your own code", () => {
    const html = renderToStaticMarkup(<AddSomeone gate={ok} code={{ url: "https://pantara.example/network/add?h=me", svg: "<svg></svg>" }} />);
    for (const f of ['name="handle"', 'name="name"', 'name="email"', 'name="link"', 'name="metAt"', "(private)", "Your code", "Scan to add you", "Copy link"]) expect(html).toContain(f);
    plain(html);
  });
});

describe("people you know who could do it", () => {
  // @spec Checklist 93.3 · on each plan and brick, people the owner knows who could do or supply it
  it("names them under each piece, with one tap to offer the row or invite them", () => {
    const helper = { companyId: "c1", name: "Oak Studio", handle: "oak-studio", fieldId: "GD", kind: "skills", strength: 70, says: "They work in Design", added: true, metAt: "a trade fair", linkId: "l1" };
    const rows = [{ title: "A logo", fieldId: "GD", fieldName: "Design", planId: "p1", seq: 2, jobCode: null, jobId: null, helpers: [helper] }, { title: "Bookkeeping", fieldId: "BK", fieldName: "Bookkeeping", planId: null, seq: null, jobCode: "J-9", jobId: "j9", helpers: [helper] }];
    const html = renderToStaticMarkup(<Helpers rows={rows} gate={ok} />);
    expect(html).toContain("Offer it to them first");
    expect(html).toContain("Invite them");
    expect(html).toContain("you met at a trade fair");
    expect(helpersLine(rows, 1)).toBe("2 pieces have someone you know · 1 private link to look at");
    expect(renderToStaticMarkup(<Helpers rows={[]} gate={ok} />)).toContain("Add the people you know");
  });
});
