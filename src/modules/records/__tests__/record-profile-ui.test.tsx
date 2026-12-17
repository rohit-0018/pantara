// A company's record after the client call of 2026-11-26 (35:34 to 36:56): no background pattern, the badges shown, the figures as Home's
// tiles, a Follow button that never fakes a Following, Report as a small word, a card on every other company's name, and no control that
// changes the record for anyone but a viewer acting as its company.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/" }));

import { Hero, RecordScore, isVerified } from "../ui/record/Hero";
import { Tiles, Sides } from "../ui/record/Strips";
import { Wall } from "../ui/record/Wall";
import { Vouches, AcceptedFromOthers, Voices } from "../ui/record/Sections";
import { FollowButton } from "../ui/record/FollowButton";
import { NamePeek } from "../ui/record/NamePeek";
import { peekOf } from "../ui/record/peeks";
import { RaceBadge } from "../ui/record/RaceBadge";
import { initialsFor } from "../ui/record/initials";
import type { RecordView } from "../queries";
import type { RecordExtras } from "../record-queries";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../../../..", f), "utf8");
const at = new Date("2026-10-01T10:00:00Z");
const delivery = (n: number, poster: string) => ({ id: `j${n}`, code: `J-0000${n}`, title: `Audit ${n}`, price: 120_000n, currency: "GBP", confirmed_at: at, paid_at: null, state: "confirmed", poster_name: `${poster} Ltd`, poster_handle: poster, poster_face: null,
  field_name: "Security", hue_room: "#eee", hue_deep: "#333", demo: false, signed_by: `${poster} Ltd`, pinned: false, hidden: false });
const record = (over: Partial<RecordView> = {}, kind = "member"): RecordView => ({
  company: { id: "c1", handle: "acme", name: "Acme Works", face: "Gold", kind: "company", state: "active", created_at: at, demo: false, in_directory: true, trade: "Audits", location: "Leeds", size: "2-10", description: null, headline: "Audits that ship", summary: null,
    logo_file_id: null, photo_file_id: null, personal_profile_attached: false, score_audience: "public", score_detail: "full" },
  badges: { accreditedRaiser: true, investor: null }, viewerKind: kind, redirectedFrom: null, map: {}, visibility: {},
  score: { value: 61, components: { identity: { points: 20, emailProven: true, identityPassed: true, entityPassed: true }, delivery: { confirmed: 3, alpha: 4.5, counterparties: 2 } } }, scoreTrace: null, scoreHistory: [],
  fields: [], people: 3, documents: [], licences: [], deliveries: [delivery(1, "north"), delivery(2, "north"), delivery(3, "fieldstone")], deliveriesTotal: 3, concentration: 2 / 3,
  tallies: { delivered: 3, accepted: 4, failed: 0 }, social: [], profiles: [], vouches: [{ id: "v1", year: 2026, confirmed_at: at, from_name: "North Ltd", from_handle: "north", from_face: null, field_name: "Security" }], views: null, sections: [],
  ...over,
} as unknown as RecordView);
const extras = (signedIn = true) => ({ voices: [{ name: "North Ltd", handle: "north", face: null, n: 2, first: at, last: at, latest: { job_id: "j1", code: "J-00001", note: "Clean work", at, name: "North Ltd", handle: "north", face: null } }], acceptances: 2,
  accepted: [{ id: "a1", code: "J-00009", title: "Brand refresh", note: "Lovely", at, name: "Fieldstone", handle: "fieldstone", face: null }],
  counts: signedIn ? { issued: 5, accepted: 2, worked: 4 } : null, rooms: [], projects: [], availability: null, openPosted: null } as unknown as RecordExtras);
const gate = () => ({ ok: true as const });

describe("the head of a record is flat (2026-11-26: \"weird lines, text, like boxes ... not consistent shapes\")", () => {
  it("draws no security pattern, rosette, dashed ring or tilting card, and its stylesheet paints none", () => {
    const html = renderToStaticMarkup(<><Hero r={record()} tz="Europe/London" /><RecordScore r={record()} /></>); // the score sits in the right column (2026-12-04)
    for (const gone of ["rec-guil", "rec-mono", "rec-seal", "rec-holo", "rec-glint", "rec-cred", "fx-sheen"]) expect(html).not.toContain(gone);
    expect(html).toContain('aria-label="Trust Score"');
    expect(html).not.toMatch(/–|—/); // the likely range reads "Likely 30 to 50", never with a dash
    const css = read("src/modules/records/ui/record/depth.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/rec-guil|rec-mono|rec-seal|gradient\(/);
  });

  it("shows the badges the page composes, and a check that does not make it verified yet as words", () => {
    const html = renderToStaticMarkup(<Hero r={record()} tz="Europe/London" badges={<RaceBadge face="Gold" />} />);
    expect(html).toContain('aria-label="Badges"');
    expect(html).toContain("Gold on the Race");
    expect(isVerified(record())).toBe(true);
    const half = record({ score: { value: 40, components: { identity: { points: 6, emailProven: true, identityPassed: true, entityPassed: false } } } } as Partial<RecordView>);
    expect(isVerified(half)).toBe(false);
    expect(renderToStaticMarkup(<Hero r={half} tz="Europe/London" />)).toContain("Identity checked");
  });
});

describe("a company's mark without a picture is always a letter (controller's check 2026-11-27: never a dot or an empty square)", () => {
  it("takes the name's first letters, else the handle's first character", () => {
    expect(initialsFor("Acme Works Ltd", "acme")).toBe("AW");
    expect(initialsFor("", "acme")).toBe("A");
    expect(initialsFor(null, "9lives")).toBe("9");
    expect(initialsFor("★ · —", "studio-x")).toBe("S");
    const head = renderToStaticMarkup(<Hero r={record({ company: { ...record().company, name: "★" } } as Partial<RecordView>)} tz="Europe/London" />);
    expect(head).toMatch(/size-full grid place-items-center[^>]*>A<\/span>/); // @acme, in the profile's big picture (2026-12-04 social head)
    const wall = renderToStaticMarkup(<Wall r={record({ deliveries: [{ ...delivery(1, "north"), poster_name: "" }] } as Partial<RecordView>)} x={extras()} tz="Europe/London" gate={gate} all={false} moreHref="#" fields={[]} credentials={null} showScore={false} />);
    expect(wall).toMatch(/bg-sunk grid place-items-center text-\[10\.5px\] font-bold text-ink">N<\/span>/); // the confirming company on its job card
  });
});

describe("only a viewer acting as the company gets the doors that change it (2026-11-26: \"Why can I edit someone else's profile?\")", () => {
  it("Edit the record shows for own, never for a member of it acting as another company", () => {
    expect(renderToStaticMarkup(<Hero r={record({}, "self")} tz="Europe/London" own />)).toContain("Edit the record");
    expect(renderToStaticMarkup(<Hero r={record({}, "self")} tz="Europe/London" own={false} />)).not.toContain("Edit the record");
    expect(renderToStaticMarkup(<Hero r={record({}, "member")} tz="Europe/London" />)).not.toContain("Edit the record");
  });

  it("pin, hide and the credential on the wall, and Withdraw on vouches, follow own as well", () => {
    const wall = (own: boolean) => renderToStaticMarkup(<Wall r={record({}, "self")} x={extras()} tz="Europe/London" gate={gate} all={false} moreHref="#" fields={[]} credentials={0} showScore own={own} />);
    expect(wall(true)).toContain("Pin · show first");
    expect(wall(true)).toContain("Portable credential");
    expect(wall(false)).not.toContain("Pin · show first");
    expect(wall(false)).not.toContain("Portable credential");
    expect(renderToStaticMarkup(<Vouches r={record({}, "self")} gate={gate} own />)).toContain("Take off"); // a recommendation on your own record you may take off (design/56)
    expect(renderToStaticMarkup(<Vouches r={record({}, "self")} gate={gate} own={false} />)).not.toContain("Take off");
  });

  it("the page reads own from acting as the company and not previewing, and the lens with its Change what shows needs it too", () => {
    const page = read("src/app/(public)/record/[handle]/page.tsx");
    expect(page).toContain("const mine = !!actor && actor.companyId === c.id;");
    expect(page).toContain("const own = self && mine && !previewAs;");
    expect(page).toContain("{mine && (self || previewAs) && (");
    for (const k of ["<Wall ", "<Attached ", "<Vouches "]) expect(page.slice(page.indexOf(k), page.indexOf("/>", page.indexOf(k)))).toContain("own={own}");
    expect(page).toMatch(/<Hero [^>]*own=\{own\}/);
  });
});

describe("the figures as one hairline strip (2026-11-28, before that Home's tiles of 2026-11-26)", () => {
  it("a stranger reads four tiles, a member three more besides, the last row full", () => {
    const stranger = renderToStaticMarkup(<Tiles r={record()} x={extras(false)} />);
    for (const l of ["Settled to them", "Taken on", "Handed back", "On Pantara"]) expect(stranger).toContain(l);
    expect(stranger).not.toContain("Jobs posted");
    expect((stranger.match(/class="rec-fig /g) ?? []).length).toBe(4);
    const member = renderToStaticMarkup(<Tiles r={record()} x={extras(true)} />);
    for (const l of ["Jobs posted", "Worked with", "They confirmed"]) expect(member).toContain(l);
    expect(member).toContain("col-span-2 lg:col-span-2"); // 7 tiles: the last one fills the row
  });

  it("the lead Work confirmed tile and its split bar by company are gone (the owner 2026-12-04: \"remove the content\")", () => {
    const html = renderToStaticMarkup(<Tiles r={record()} x={extras()} />);
    expect(html).not.toContain("Work confirmed");
    expect(html).not.toContain("Confirmed by 2 companies");
    expect(html).not.toContain('role="img"');
  });

  it("the two sides are two tiles of one shape, the second named Pantara Life", () => {
    const html = renderToStaticMarkup(<Sides r={record({}, "self")} />);
    expect((html.match(/rec-tile flex-1/g) ?? []).length).toBe(2);
    expect(html).toContain("Pantara Life");
    expect(html).not.toContain("Nobody can write a line of it");
  });
});

describe("follow, report and the name's card", () => {
  it("Follow is real: Follow and its count, or Following with its tick once followed (client call 2026-11-26, 36:45)", () => {
    // @spec design/calls/2026-11-26-call-transcript 36:45 · follow with an animation
    const id = "00000000-0000-7000-8000-0000000000c1";
    const off = renderToStaticMarkup(<FollowButton name="Acme Works" companyId={id} on={false} followers={2} gate={{ ok: true }} />);
    expect(off).toContain('aria-label="Follow Acme Works"'); expect(off).toContain("rec-follow"); expect(off).toContain("2 followers");
    expect(off).not.toContain("Following");
    const onn = renderToStaticMarkup(<FollowButton name="Acme Works" companyId={id} on followers={1} gate={{ ok: true }} />);
    expect(onn).toContain("Following"); expect(onn).toContain("rec-follow-tick"); expect(onn).toContain("1 follower<");
    expect(read("src/modules/records/ui/record/FollowButton.tsx")).not.toContain("Coming soon");
  });

  it("Report on another's record is a button like the doors beside it that opens its form, not a heading (the owner 2026-12-04)", () => {
    const page = read("src/app/(public)/record/[handle]/page.tsx");
    expect(page).toContain("<summary className={MENU}>Report</summary>");
    expect(page).not.toContain("Report this company</summary>");
  });

  it("another company's name is a link that draws its line on hover; its card says only what the page knows", () => {
    const html = renderToStaticMarkup(<NamePeek name="North Ltd" handle="north" face={null} />);
    expect(html).toContain('href="/record/north"');
    expect(html).toContain("rec-namelink");
    expect(peekOf({ scores: { north: 72, hidden: null }, jobs: { north: 2 }, of: "Acme" }, "north")).toEqual({ score: 72, jobs: 2, of: "Acme" });
    expect(peekOf({ scores: { hidden: null }, jobs: {}, of: "Acme" }, "hidden")).toEqual({ score: null }); // kept from them: "Private"
    expect(peekOf({ scores: {}, jobs: {}, of: "Acme" }, "unknown")).toEqual({}); // not known here: nothing is made up
    const css = read("src/modules/records/ui/record/peek.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/gradient\(/);
    expect(css).toMatch(/\.rec-namelink:is\(:hover, :focus-visible\)::after \{ transform: scaleX\(1\); \}/);
  });
});

describe("what the members read stays plain: no job codes, no monospace, no signal dots", () => {
  it("the wall, the voices and the work accepted from others show no job code", () => {
    const wall = renderToStaticMarkup(<Wall r={record()} x={extras()} tz="Europe/London" gate={gate} all={false} moreHref="#" fields={[]} credentials={null} showScore={false} />);
    const voices = renderToStaticMarkup(<Voices x={extras()} tz="Europe/London" all={false} moreHref="#" />);
    const accepted = renderToStaticMarkup(<AcceptedFromOthers x={extras()} tz="Europe/London" all={false} moreHref="#" />);
    for (const html of [wall, voices, accepted]) { expect(html).not.toMatch(/J-0000\d<\//); expect(html).not.toContain("font-mono"); }
    expect(wall).not.toContain("rec-wax");
    expect(accepted).not.toMatch(/w-6 h-6 rounded-full/);
  });

  it("no lane file draws a small round mark for a state", () => {
    for (const f of ["src/modules/records/ui/record/Score.tsx", "src/modules/records/ui/record/Sections.tsx", "src/modules/records/ui/record/Strips.tsx", "src/modules/records/ui/record/Hero.tsx"]) {
      // a mark, not a bar: size-N, or w-N with h-N, rounded all round (a progress bar is h-1.5 rounded-full and stays)
      expect(read(f), f).not.toMatch(/\bsize-(1|1\.5|2|2\.5|3|4)\b[^"]*rounded-full|rounded-full[^"]*\bsize-(1|1\.5|2|2\.5|3|4)\b|\bw-(1|1\.5|2|2\.5|3|4|6) h-(1|1\.5|2|2\.5|3|4|6)\b[^"]*rounded-full/);
    }
  });
});
