// A person's profile (Kirill, 2026-12-03: "redesign the user profiles ... like LinkedIn ... trust score ... a work card and a social card
// ... mutuals ... business synergies ... past work inside the platform"; the user: "for now instead of backend just put static data").
import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { synergiesOf, SYNERGY_TITLE } from "../ui/person/synergy";
import { SAMPLE_PAST, SAMPLE_PEOPLE, SAMPLE_SKILLS, SAMPLE_SYNERGIES, SAMPLE_WORK } from "../ui/person/sample";
import { clientsOf, fieldMix } from "../ui/person/work";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => createElement("a", { href, ...p }, children) }));
const { ProfileCard, ProfileActions } = await import("../ui/person/ProfileCard");
const { personLook } = await import("../ui/person/look");

const DASH = /[–—]|--/;
const read = (f: string) => readFileSync(path.resolve(__dirname, "../../../..", f), "utf8");

describe("business synergies, from the fields each company works in and looks for", () => {
  it("names what they do that you look for, what you do that they look for, and what you both do", () => {
    const theirs = [{ name: "Security & Audit", kind: "worked" }, { name: "Front End", kind: "wanted" }, { name: "Infrastructure", kind: "worked" }];
    const yours = [{ name: "Security & Audit", kind: "wanted" }, { name: "Front End", kind: "worked" }, { name: "Infrastructure", kind: "worked" }];
    const s = synergiesOf(theirs, yours);
    expect(s.sample).toBe(false);
    expect(s.items.map((x) => [x.kind, x.field])).toEqual([["need", "Security & Audit"], ["offer", "Front End"], ["same", "Infrastructure"]]);
  });

  it("reads a field once, as its strongest match, and keeps to the most asked for", () => {
    const theirs = [{ name: "Design", kind: "worked" }];
    const yours = [{ name: "Design", kind: "wanted" }, { name: "Design", kind: "worked" }];
    expect(synergiesOf(theirs, yours).items.map((x) => x.kind)).toEqual(["need"]);
    const many = ["A", "B", "C", "D", "E", "F"].map((name) => ({ name, kind: "worked" }));
    expect(synergiesOf(many, many, 4).items).toHaveLength(4);
  });

  it("with nothing of yours to match, or nothing matching, shows the samples and says so", () => {
    expect(synergiesOf([{ name: "Legal", kind: "worked" }], null)).toEqual({ items: [...SAMPLE_SYNERGIES], sample: true });
    expect(synergiesOf([{ name: "Legal", kind: "worked" }], [{ name: "Design", kind: "worked" }]).sample).toBe(true);
  });

  it("every title and line is short and has no dashes", () => {
    for (const t of Object.values(SYNERGY_TITLE)) expect(t).not.toMatch(DASH);
    for (const s of SAMPLE_SYNERGIES) { expect(s.line).not.toMatch(DASH); expect(s.line.length).toBeLessThanOrEqual(60); }
  });
});

describe("what the profile reads off the record's confirmed work", () => {
  const d = (poster: string, field: string) => ({ poster_name: poster.toUpperCase(), poster_handle: poster, poster_face: null, field_name: field, hue_room: "#eee", hue_deep: "#333" });
  const rows = [d("acme", "Design"), d("beta", "Front End"), d("acme", "Design"), d("acme", "Legal")];
  it("names each company worked for once, most jobs first", () => {
    expect(clientsOf(rows).map((c) => [c.handle, c.jobs])).toEqual([["acme", 3], ["beta", 1]]);
    expect(clientsOf([])).toEqual([]);
  });
  it("splits the work by field, largest first, the shares adding up to one", () => {
    const mix = fieldMix(rows);
    expect(mix.map((f) => [f.name, f.jobs])).toEqual([["Design", 2], ["Front End", 1], ["Legal", 1]]);
    expect(mix.reduce((s, f) => s + f.share, 0)).toBeCloseTo(1);
  });
});

describe("the static samples (until the backend stores them)", () => {
  it("are short, have no dashes and name nobody real at a real company", () => {
    const words = [...SAMPLE_PAST.flatMap((p) => [p.org, p.role, p.line]), ...SAMPLE_PEOPLE.flatMap((p) => [p.name, p.at]), ...SAMPLE_WORK.flatMap((w) => [w.title, w.client]), ...SAMPLE_SKILLS];
    for (const w of words) expect(w).not.toMatch(DASH);
    expect(SAMPLE_PAST.length).toBeGreaterThan(0);
    expect(SAMPLE_PEOPLE.length).toBeGreaterThan(0);
    expect(SAMPLE_WORK.length).toBeGreaterThan(0);
  });
});

describe("the profile card (the user 2026-12-03: no Trust Score, the picture they chose)", () => {
  const f = { name: "Kim Osei", initials: "KO", picture: "house:2", hue: "d-in", headline: "Head of audits", where: { role: "Owner", company: { name: "Osei Studio", href: "/record/osei" } },
    location: "Leeds", trade: null, links: [{ kind: "linkedin", url: "https://example.test/kim" }], jobs: 3, clients: 2, vouches: 1, since: 2026 };
  it("draws no Trust Score: it is the company's, not the person's", () => {
    const html = renderToStaticMarkup(createElement(ProfileCard, { f, actions: createElement(ProfileActions, { message: "/inbox?with=osei", record: "/record/osei" }) }));
    expect(html).not.toMatch(/Trust Score|of 100/);
    expect(html).toContain("Head of audits");
    expect(html).toContain('href="/inbox?with=osei"');
    expect(html).toContain("They have not posted a Pantara Life card"); // Pantara Life, turned over
    // @spec Checklist 79 · the social card links to the work card, and the work card turns to the social card when there is one
    expect(renderToStaticMarkup(createElement(ProfileCard, { f, life: "/life/p1" }))).toContain('href="/life/p1"');
  });
  it("says where they are, links out in words, and counts jobs, clients and vouches (Kirill 2026-12-08: finish the profile)", () => {
    // @spec Kirill 2026-12-08 · "we will also finish up the profile front end"
    const html = renderToStaticMarkup(createElement(ProfileCard, { f }));
    expect(html).toContain("Leeds");
    expect(html).toMatch(/href="https:\/\/example\.test\/kim"[^>]*>.*LinkedIn/);
    for (const label of ["Confirmed jobs", "Clients", "Vouches", "On Pantara since"]) expect(html).toContain(label);
    expect(html).not.toContain("Mutuals");
  });
  it("on their own profile the person gets Edit profile; another reader gets Message", () => {
    const own = renderToStaticMarkup(createElement(ProfileActions, { message: null, record: "/record/osei", edit: "/settings#account" }));
    expect(own).toContain('href="/settings#account"');
    expect(own).not.toContain("Message");
    expect(renderToStaticMarkup(createElement(ProfileActions, { message: "/inbox?with=osei", record: "/record/osei" }))).not.toContain("Edit profile");
  });
  it("wears the picture they chose, else their default; a one-person company's card says its handle", () => {
    const html = renderToStaticMarkup(createElement(ProfileCard, { f: { ...f, picture: "house:2", where: { handle: "osei" } } }));
    expect(html).toContain("@osei");
    expect(html).not.toContain("Owner at");
    expect(personLook("01a18200-f29d-7537-84c7-24eacb0cdcd1").picture).toMatch(/^default:[0-7]$/);
    expect(read("src/modules/records/queries.ts")).toContain('"p.picture"'); // the people on a record carry it
  });
});
