// My Work after the client call of 2026-11-26 (31:19 to 32:18): the map of where every job stands, the done mark beside what it marks,
// the plan cap beside the controls instead of a row of its own, and legend keys that are squares, not dots.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/work", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, scroll: _s, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; scroll?: boolean; prefetch?: boolean }) => <a href={href} {...rest}>{children}</a> }));

import type { WorkRow } from "../queries";
import { WorkMap, mapOf, laneOf, sideOf, LANE_SHOWN } from "../ui/work/Map";
import { DoneTick } from "../ui/work/DoneTick";
import { CapMeter } from "../ui/work/Closing";
import { Projects } from "../ui/work/Projects";
import { WorkCard } from "../ui/work/Card";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const ME = "11111111-1111-7111-8111-111111111111", THEM = "22222222-2222-7222-8222-222222222222";
const NOW = Date.UTC(2026, 10, 27, 12);
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
let n = 0;
/** A work row as workRow draws it, held by me unless said otherwise. */
const row = (over: Partial<WorkRow> = {}): WorkRow => {
  n++;
  return {
    id: `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`, code: `J-TEST${String(n).padStart(3, "0")}`, title: `Job number ${n}`, state: "accepted", price: 100000n, currency: "GBP",
    deadline: new Date(NOW + 5 * 86_400_000), posted_at: new Date(NOW - 10 * 86_400_000), accepted_at: new Date(NOW - 5 * 86_400_000), company_id: THEM, holder_company_id: ME,
    mine: true, offered: false, move: null, fundWait: null, waitsOn: null, fundingNote: null, iConfirmed: false, confirmedBy: [], my_confirmed_at: null, offers: 0, questions: 0, handOns: 0,
    poster_name: "Northwind Labs", poster_handle: "northwind", poster_face: null, poster_logo: null, holder_name: "Me Co", holder_handle: "meco", holder_face: null, holder_logo: null,
    field_id: "SC", field_name: "Security & Audit", hue_solid: "#e11d48", hue_room: "#fde4ea", hue_deep: "#8c1a34", card_bg: null, room_id: null, demo: false, overdue: false, no_criteria: false,
    ...over,
  } as unknown as WorkRow;
};

describe("the map at the top of My Work (client call 2026-11-26, 31:19: 'a map, interactive, where the data lies')", () => {
  // @spec §The work list · 1, 3, U1
  const held = [
    row({ title: "Offered over to me", state: "accepted", mine: false, offered: true, holder_company_id: THEM, move: "accept a hand-on" }),
    row({ title: "Running one", move: "deliver" }),
    row({ title: "Running two", move: "deliver", fundWait: "Northwind Labs to fund £1,000" }),
    row({ title: "Delivered one", state: "delivered" }),
    row({ title: "Both ticked one", state: "confirmed" }),
    row({ title: "Paid one", state: "paid" }),
    row({ title: "Handed back by me", state: "withdrawn" }),
  ];
  const issued = [
    row({ title: "My open post", state: "open", company_id: ME, holder_company_id: null, mine: false, holder_name: null, move: "decide an offer", offers: 1 }),
    row({ title: "My post in dispute", state: "disputed", company_id: ME, holder_company_id: THEM, mine: false, holder_name: "Kestrel" }),
  ];
  const all = [...held, ...issued];

  it("each job sits on its side and in the lane of its state; a hand-on offered to you is yours to start", () => {
    expect(all.map((r) => sideOf(r, ME))).toEqual(["held", "held", "held", "held", "held", "held", "held", "issued", "issued"]);
    expect(held.map((r) => laneOf(r))).toEqual(["start", "progress", "progress", "delivered", "topay", "done", null]);
    const m = mapOf(all, ME, "held");
    expect(m.lanes.map((l) => [l.lane.id, l.rows.length])).toEqual([["start", 1], ["progress", 2], ["delivered", 1], ["topay", 1], ["done", 1]]); // no Frozen lane with nothing frozen
    expect(m.total).toBe(6);
    expect(m.ended).toBe(1);
    expect(mapOf(all, ME, "issued").lanes.map((l) => l.lane.id)).toEqual(["start", "progress", "delivered", "frozen", "topay", "done"]); // frozen while something is
  });

  it("draws counts per lane, small cards that open their job, a head that narrows the board below to its state, and the done mark beside what is done", () => {
    const html = renderToStaticMarkup(<WorkMap rows={all} companyId={ME} side="held" sp={{}} now={NOW} />);
    expect(html).toContain("Where your work stands");
    expect(html).toContain('aria-label="In progress, 2 jobs"');
    expect(html).toContain('href="/work?side=held&amp;state=accepted"'); // the lane's head: the page's own state filter
    expect(html).toContain('href="/jobs/' + held[1]!.code + '"');
    expect(html).toContain("Offered to you"); // the held side's first lane
    expect(html).toContain("To be paid");
    expect(html.match(/>Your move</g)).toHaveLength(2); // the offered hand-on and Running one; Running two waits on the money, so it is not pushed
    const done = html.slice(html.indexOf('<li data-lane="done"'));
    expect(done.match(/data-done="true"/g)).toHaveLength(1); // the paid job's chip, with its drawn tick (no green disc by the lane's count, 2026-11-27)
    expect(done).toMatch(/data-done="true"[^>]*>.*Paid</);
    expect(html).toContain('role="img" aria-label="Offered to you 1, In progress 2, Delivered 1, To be paid 1, Done 1"'); // the bar over the lanes
    expect(html).toContain("1 ended");
    expect(html).not.toContain("Handed back by me"); // an ended job is counted, not laid out
  });

  it("a lane in use rings and its head lets go; a long lane says how many more", () => {
    const many = Array.from({ length: LANE_SHOWN + 2 }, () => row({ state: "accepted" }));
    const html = renderToStaticMarkup(<WorkMap rows={many} companyId={ME} side="held" sp={{ state: "accepted" }} now={NOW} />);
    expect(html).toMatch(/data-lane="progress" data-on="true"/);
    // "2 more" opens the rest in the lane itself (user 2026-12-01: "clicking 1 more doesn't expand and show the things")
    expect(html).toMatch(/<details class="wm-more[^"]*"><summary[^>]*>.*2 more.*<\/summary><ol[^>]*>(.*data-job-card.*){2}<\/ol><\/details>/s);
    expect(html.match(/data-job-card=/g)).toHaveLength(LANE_SHOWN + 2);
    expect(html).toContain('aria-current="true" aria-label="In progress, 6 jobs"');
    expect(renderToStaticMarkup(<WorkMap rows={[]} companyId={ME} side="held" sp={{}} now={NOW} />)).toBe(""); // nothing to map, nothing drawn
  });
});

describe("the done mark and the plan cap sit beside the content (client call 2026-11-26, 31:40 and 32:18)", () => {
  it("the done mark is a disc there from the first frame with a ring and a tick that draw, inside its own box", () => {
    const html = renderToStaticMarkup(<DoneTick size={16} delay={120} />);
    expect(html).toContain('class="work-done-disc"');
    expect(html).toContain('pathLength="1"');
    expect(html).toContain("--done-delay:120ms");
    expect(html).toContain('viewBox="0 0 24 24"');
  });

  it("a paid job's card wears Done with the mark in the face's corner, where a running job's clock sits", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const html = renderToStaticMarkup(<WorkCard r={row({ state: "paid", holder_company_id: co.id, deadline: new Date(NOW - 86_400_000) })} actor={actor} now={NOW} />);
    expect(html).toContain("data-done-chip");
    expect(html).toContain("data-done");
    expect(html).not.toContain(">due "); // the old date said nothing once the work was done
    const running = renderToStaticMarkup(<WorkCard r={row({ state: "accepted", holder_company_id: co.id })} actor={actor} now={NOW} />);
    expect(running).not.toContain("data-done-chip");
  });

  it("the plan cap is one pill in the control row with its bar at its true length, and nothing at all on a plan with no cap", () => {
    const html = renderToStaticMarkup(<CapMeter s={{ plan: "Free", openCap: 20, openPosted: 3, confirmed: 0 }} />);
    expect(html).toContain('href="/premium"');
    expect(html).toContain("of 20 open jobs");
    expect(html).toContain("width:15%");
    expect(html).not.toContain("stack-seg"); // StackBar's grow from nothing is not used here
    expect(renderToStaticMarkup(<CapMeter s={{ plan: "House", openCap: Infinity, openPosted: 3, confirmed: 0 }} />)).toBe("");
  });

  it("a project is the Projects list's card: its tile, ring and chain, your jobs outlined, and never a dot (client 2026-12-03)", () => {
    const html = renderToStaticMarkup(<Projects side="held" rolls={[{ code: "P-TEST1", title: "Explorer v2", hue: "#7c3aed", segments: [{ code: "J-1", state: "paid", mine: true }, { code: "J-2", state: "accepted", mine: false }], yours: 1, total: 2, frees: 1 }]} />);
    expect(html).toContain("fx-tilt"); // leans toward the pointer, as on /projects
    expect(html).toContain("rounded-[18px] border border-line bg-surface p-4");
    expect(html).toContain("ring-fill");
    expect(html).toMatch(/title="J-1 · closed · yours"[^>]*outline:2px solid var\(--color-ink\)/);
    expect(html).toContain('href="/projects/P-TEST1"');
    expect(words(html)).toMatch(/1 of 2 yours to do/);
    expect(html).not.toMatch(/rounded-full[^"]*" style="background:var\(--color-verified\)/); // no dot keys
  });
});
