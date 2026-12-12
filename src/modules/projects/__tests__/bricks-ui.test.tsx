// The project page's bricks after the client call of 2026-11-26: three sizes (mini on the map, medium in lists and panels, the Market's
// own large), the Pantara AI and Optional tags side by side, a brick's checks, finished work opened in place with Merge, the bricks you
// sell, the move menu, and no signal dots.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({ addSoldAction: async () => ({ ok: true }), removeSoldAction: async () => ({ ok: true }), setDependencyAction: async () => ({ ok: true }), removeDependencyAction: async () => ({ ok: true }), reorderAction: async () => ({ ok: true }), addJobAction: async () => ({ ok: true }), removeJobAction: async () => ({ ok: true }), editPlanBrickAction: async () => ({ ok: true }), inviteCompanyAction: async () => ({ ok: true }), respondProjectAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/project-map", () => ({ moveBrickAction: async () => ({ ok: true }), addBrickAction: async () => ({ ok: true }), quoteRunAction: async () => ({ ok: true, quotes: [], total: 0, skipped: [] }), runProjectAction: async () => ({ ok: true, says: "" }), postReadyAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }), postPlanAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));

import type { MapNode } from "../map";
import type { ProjectView } from "../project-queries";
import type { Workspace } from "../workspace-queries";
import { BrickTags, Checks, MediumBrick } from "../ui/brick/BrickCard";
import { brickExtras, checksOf, type BrickExtra } from "../ui/brick/extras";
import { NodeCard } from "../ui/map/NodeCard";
import { NodeDetails } from "../ui/map/NodeDetails";
import { MoveMenu } from "../ui/map/MoveMenu";
import { ProjectMapView } from "../ui/ProjectMap";
import { Sells } from "../ui/panel/Sells";
import { Sequence } from "../ui/panel/Sequence";
import { Steps } from "../ui/Steps";
import { MapSection } from "../ui/MapSection";
import { mapOf } from "../map-of";
import { Companies } from "../ui/Companies";
import type { Arrange } from "../ui/map/arrange";

const node = (id: string, over: Partial<MapNode> = {}): MapNode => ({
  id, kind: "job", title: `Job ${id}`, code: `J-RJ${id.toUpperCase().padEnd(5, "A")}`, field: { name: "Design", solid: "#ff9159", deep: "#a3522b" }, state: "open", label: "Open", after: [], mine: false,
  ai: null, price: "£1,200", holder: null, due: "3 Dec", href: `/jobs/J-${id}`, waitsOn: [], blockedBy: [], unseenBlockers: 0, frees: 0, planId: null, seq: null, ...over,
});
const look = { backgroundImage: "linear-gradient(150deg, #ff9159, #a3522b)" };
const x = (over: Partial<BrickExtra> = {}): BrickExtra => ({ look, checks: null, ai: null, optional: false, result: null, ...over });
const at = { x: 0, y: 0, col: 0 };
/** what a reader sees: the words, not the markup (a job's code stays in its link) */
const seen = (html: string) => html.replace(/<[^>]+>/g, " ");
/** a small round mark that signals a state: a rounded-full element no bigger than 12px with nothing in it */
const DOTS = /<span[^>]*class="[^"]*(?:size-(?:1|1\.5|2|2\.5|3)\b|size-\[(?:[4-9]|1[0-2])px\])[^"]*rounded-full[^"]*"[^>]*><\/span>|<span[^>]*class="[^"]*rounded-full[^"]*(?:size-(?:1|1\.5|2|2\.5|3)\b|size-\[(?:[4-9]|1[0-2])px\])[^"]*"[^>]*><\/span>/;

describe("the Pantara AI and Optional tags (07:02, 12:43)", () => {
  it("are one shape and one size, side by side, the plan brick's own words", () => {
    const html = renderToStaticMarkup(<BrickTags ai="can" optional />);
    const pills = [...html.matchAll(/<span title="[^"]*" class="([^"]+)"/g)].map((m) => m[1]!.replace(/bg-\S+|text-ink-2|text-brand-ink/g, "").trim());
    expect(pills).toHaveLength(2); expect(pills[0]).toBe(pills[1]);
    expect(html).toContain("Pantara AI can do this"); expect(html).toContain("Optional");
    expect(renderToStaticMarkup(<BrickTags ai={null} />)).toBe("");
  });
});

describe("the mini brick on the map (12:53, 30:51)", () => {
  it("wears its field's rule down the left (not its card's picture), its field, price, title and state, and both tags, and no job code", () => {
    // @spec user 2026-11-27 · the project steps: "go ahead with the previous version", the pictures' colours are not what the client wants
    const n = node("a", { title: "Brand kit and logo" });
    const html = renderToStaticMarkup(<NodeCard n={n} at={at} ai={null} x={x({ ai: "can", optional: true })} picking={false} pickable={false} selected={false} dim={false} onPress={() => {}} onFocus={() => {}} />);
    expect(html).not.toContain("linear-gradient(150deg, #ff9159, #a3522b)");
    expect(html).toContain('class="absolute inset-y-0 left-0 w-[4px]"');
    for (const t of ["Design", "£1,200", "Brand kit and logo", "Open", "due 3 Dec", "Pantara AI", "Optional"]) expect(html).toContain(t);
    expect(seen(html)).not.toContain(n.code!);
    expect(html).toContain('aria-label="Brand kit and logo: Open, £1,200, Pantara AI can do this, optional"');
  });
  it("says who holds a job in hand, and lights up as the place a dragged brick would land", () => {
    const html = renderToStaticMarkup(<NodeCard n={node("b", { state: "held", label: "Taken", holder: "Harbor Mint" })} at={at} ai={null} picking={false} pickable={false} selected={false} dim={false} target onPress={() => {}} onFocus={() => {}} />);
    expect(html).toContain("Taken"); expect(html).toContain("· Harbor Mint"); expect(html).toContain("shadow-[0_0_0_3px_var(--color-brand)]");
  });
});

describe("the medium brick in lists and panels", () => {
  it("carries the extra details: field, price, state, who holds it, the date, its checks and tags, and opens the job", () => {
    const html = renderToStaticMarkup(<MediumBrick title="Shop fit-out" href="/jobs/J-1" field={{ name: "Build", solid: "#2f6fed", deep: "#1a3f8f" }} price="£9,000" state={{ word: "Taken", ink: "text-brand-ink" }}
      holder="Harbor Mint" due="4d left" ai="can" optional checks={[{ text: "Signed off", met: true }, { text: "Photos", met: false }]} />);
    for (const t of ["Build", "£9,000", "Shop fit-out", "Taken", "· Harbor Mint", "· 4d left", "· 1 of 2 checks", "Pantara AI can do this", "Optional", 'href="/jobs/J-1"']) expect(html).toContain(t);
    // its rule beside it, persimmon over green for a brick Pantara AI can make (its card's picture until 2026-11-27)
    expect(html).toContain('style="background:linear-gradient(var(--color-brand) 50%, var(--color-verified) 50%)"');
  });
});

describe("a brick's checks (14:43)", () => {
  it("lists each with whether it is met, and says so when there are none", () => {
    const html = renderToStaticMarkup(<Checks checks={[{ text: "Site live", met: true }, { text: "Domain set", met: false }]} />);
    expect(html).toContain("1 of 2 met"); expect(html).toContain("Met: </span>Site live"); expect(html).toContain("Not met yet: </span>Domain set");
    expect(renderToStaticMarkup(<Checks checks={[]} />)).toContain("No checks on this brick yet.");
  });
  it("reads a job's checks as its page does: met when both sides ticked, all met once it closed", () => {
    const job = { state: "delivered", company_id: "poster", holder_company_id: "holder" };
    const ticks = [{ criterion: 0, by_company_id: "poster" }, { criterion: 0, by_company_id: "holder" }, { criterion: 1, by_company_id: "holder" }];
    expect(checksOf([{ text: "Logo" }, { text: "Colours" }], ticks, job)).toEqual([{ text: "Logo", met: true }, { text: "Colours", met: false }]);
    expect(checksOf([{ text: "Logo" }], [], { ...job, state: "paid" })).toEqual([{ text: "Logo", met: true }]);
  });
});

describe("each brick's extras from the plan", () => {
  it("tags what Pantara AI can do or does, keeps the Optional mark, the plan's checks and the finished piece", () => {
    const b = (seq: number, over: object) => ({ planId: "plan-1", seq, title: `B${seq}`, criteria: ["Done right"], postedJobId: null, after: [], ...over });
    const ws = [{ planId: "plan-1", at: "t", done: [], market: [], bricks: [
      b(1, { ai: { can: true, by: "ai", mode: "full", work: { id: "w1", state: "done", href: "/studio/plan-1/ai/w1" } } }), b(2, { ai: { can: true, by: "market", mode: "full", work: null }, optional: true }), b(3, { postedJobId: "j3" }),
    ] }] as unknown as Workspace[];
    const out = brickExtras({ jobs: [{ id: "j3" }] } as unknown as ProjectView, ws, { j3: look }, { j3: [{ text: "Keys", met: true }] });
    expect(out["plan-1:1"]).toMatchObject({ ai: "does", result: { workId: "w1" }, checks: [{ text: "Done right", met: false }] });
    expect(out["plan-1:2"]).toMatchObject({ ai: "can", optional: true });
    expect(out.j3).toMatchObject({ look, checks: [{ text: "Keys", met: true }], ai: null });
  });
});

describe("a brick's details beside the map", () => {
  it("shows its tags and checks (no card picture since 2026-11-27), what got done in place with Merge on finished parallel work, and Move for the owner", () => {
    const n = node("p:1", { kind: "brick", state: "done", ai: { state: "done", href: "/studio/p/ai/w1", what: "A logo" } });
    const html = renderToStaticMarkup(<NodeDetails n={n} ai={{ state: "done" }} x={x({ ai: "does", result: { workId: "w1" }, checks: [{ text: "Three versions", met: false }] })} onClose={() => {}} parallel onMove={() => {}} />);
    for (const t of ["What got done", "Opening…", "Merge", "Checks", "Three versions", "Move it", "Pantara AI does this"]) expect(html).toContain(t);
    expect(html).not.toContain("linear-gradient(150deg, #ff9159, #a3522b)");
  });
  it("names what a job waits on by its title, never its code, and offers no Merge or Move where they do not apply", () => {
    const html = renderToStaticMarkup(<NodeDetails n={node("c", { blockedBy: ["J-RJAAAAA"], waitsOn: ["J-RJAAAAA"] })} ai={null} x={x()} onClose={() => {}} titleOf={(c) => (c === "J-RJAAAAA" ? "Lease the unit" : c)} />);
    expect(html).toContain("Cannot be taken until Lease the unit closes."); expect(html).not.toContain("J-RJAAAAA");
    expect(html).not.toContain("Merge"); expect(html).not.toContain("Move it"); expect(html).toContain("No checks on this brick yet.");
  });
});

describe("the move menu (14:08)", () => {
  const m: Arrange = { projectId: "p1", jobs: ["a", "b"], jobDeps: { a: [], b: ["a"] }, plans: [], seqOf: {}, kind: { a: "job", b: "job", "plan-1:1": "brick" }, names: { a: "Lease the unit", b: "Design", "plan-1:1": "Logo" } };
  it("offers the moves by the brick it was dropped on, each refused one saying why on its own line", () => {
    const html = renderToStaticMarkup(<MoveMenu model={m} moved="a" onto="b" busy={false} onPick={() => {}} onClose={() => {}} />);
    expect(html).toContain('aria-label="Move Lease the unit"');
    expect(html).toContain("<b class=\"font-semibold\">Comes after</b> Design"); expect(html).toContain("Design already comes after it.");
    expect(html).toContain("<b class=\"font-semibold\">Comes before</b> Design"); expect(html).toContain("Cancel");
  });
  it("says to post the brick first for a move across a job and an unposted brick", () => {
    const html = renderToStaticMarkup(<MoveMenu model={{ ...m, seqOf: { "plan-1:1": { planId: "plan-1", seq: 1 } } }} moved="a" onto="plan-1:1" busy={false} onPick={() => {}} onClose={() => {}} />);
    expect(html).not.toContain("Coming soon"); expect(html).toMatch(/Post .+ first/);
  });
});

describe("the project's map", () => {
  const nodes = [node("a", { title: "Lease the unit" }), node("b", { title: "Design", after: ["a"], state: "waiting", label: "Waiting" })];
  it("draws mini bricks with their looks and tags, tells the owner a brick can be dragged, and has no signal dots", () => {
    const html = renderToStaticMarkup(<ProjectMapView nodes={nodes} slots={{}} list={null} canRun canAdd initialView="map" unseen={0} extras={{ a: x({ ai: "can" }), b: x({ optional: true }) }}
      arrange={{ projectId: "p1", jobs: ["a", "b"], jobDeps: { a: [], b: ["a"] }, plans: [], seqOf: {}, kind: { a: "job", b: "job" }, names: { a: "Lease the unit", b: "Design" } }} />);
    expect(html).toContain("Drag a brick onto another to move it."); expect(html).toContain("Optional"); expect(html).toContain("Pantara AI");
    expect(html).not.toMatch(DOTS); expect(html).not.toContain("font-mono");
  });
  it("offers no dragging to a reader who cannot change the project", () => {
    expect(renderToStaticMarkup(<ProjectMapView nodes={nodes} slots={{}} list={null} canRun={false} canAdd={false} initialView="map" unseen={0} />)).not.toContain("Drag a brick onto another");
  });
});

const job = (id: string, over: object = {}) => ({
  id, code: `J-RJ${id.toUpperCase()}AAAA`, title: `Job ${id}`, state: "open", derived: "open", price: 120000n, currency: "GBP", deadline: null, posted_at: new Date("2026-11-20"), accepted_at: null, delivered_at: null, confirmed_at: null, paid_at: null,
  holder_company_id: null, holder_name: null, holder_face: null, field_name: "Design", hue_solid: "#ff9159", hue_deep: "#a3522b", hue_room: "#fde", mine: false, waitsOn: [], blockedBy: [], unseenBlockers: 0, frees: 0, step: 0, ...over,
});
const tz = { timezone: "Europe/London", locale: "en-GB" } as never;

describe("the steps list is medium bricks (30:51)", () => {
  it("names what a step waits on by title, shows no job code, and wears each brick's look and checks", () => {
    const a = job("a", { title: "Lease the unit", frees: 1 }), b = job("b", { title: "Fit-out", derived: "blocked", blockedBy: ["J-RJAAAAA"], waitsOn: ["J-RJAAAAA"], step: 1 });
    const p = { id: "p1", code: "P-RJX", isOwner: false, unseen: 0, jobs: [a, b], steps: [[a], [b]], deps: [{ job_id: "b", depends_on_job_id: "a" }] } as unknown as ProjectView;
    const html = renderToStaticMarkup(<Steps p={p} gate={() => ({ ok: true })} tz={tz} candidates={[]} now={Date.parse("2026-11-27")} extras={{ b: x({ checks: [{ text: "Keys back", met: false }] }) }} />);
    expect(html).toContain("Cannot be taken until Lease the unit closes."); expect(html).toContain("Waiting"); expect(html).toContain("0 of 1 checks");
    expect(seen(html)).not.toMatch(/J-RJ/); expect(html).toContain('href="/jobs/J-RJBAAAA"');
  });
});

describe("bricks you sell (40:14)", () => {
  it("lists the project's bricks the reader's company holds, with what each pays", () => {
    const html = renderToStaticMarkup(<Sells p={{ jobs: [job("a", { title: "Plumbing first fix", mine: true, state: "accepted", derived: "running" }), job("b")] } as unknown as ProjectView} />);
    expect(html).toContain("Bricks you sell"); expect(html).toContain("Plumbing first fix"); expect(html).toContain("£1,200"); expect(html).not.toContain("Job b");
  });
  it("says when there are none in someone else's project", () => {
    const html = renderToStaticMarkup(<Sells p={{ jobs: [job("b")] } as unknown as ProjectView} />);
    expect(html).toContain("Nothing you sell is in it yet."); expect(html).not.toContain("Coming soon");
  });
  it("in your own project: the money for each brick, your customers, and Add a brick you sell from the jobs you hold (40:14)", () => {
    // @spec design/calls/2026-11-26-call-transcript 40:14 · overview what you sell inside a project
    const sold = { projectId: "p1", bricks: [{ id: "j1", code: "J-PLAAAA1", title: "Boiler swap", state: "paid", price: 120_000n, currency: "GBP", customer: { name: "Harbor Mint", handle: "harbor-mint" }, money: "paid" as const, got: 120_000n }],
      payments: [{ currency: "GBP", paid: 120_000n, held: 0n, toPayIn: 0n, unfunded: 0n }], customers: [{ name: "Harbor Mint", handle: "harbor-mint", jobs: 1, total: [{ currency: "GBP", amount: 120_000n }] }],
      candidates: [{ id: "j2", code: "J-PLAAAA2", title: "Radiator fit", customer: "Blue Pipe" }] };
    const html = renderToStaticMarkup(<Sells p={{ jobs: [] } as unknown as ProjectView} sold={sold} gate={() => ({ ok: true })} />);
    expect(html).toContain("Paid to you"); expect(html).toContain("£1,200"); expect(html).toContain("Your customers");
    expect(html).toContain('href="/record/harbor-mint"'); expect(html).toContain("Radiator fit · Blue Pipe · J-PLAAAA2");
    expect(html).toContain("Add a brick you sell"); expect(html).not.toContain("Coming soon");
  });
});

describe("the timeline has no round marks and no codes", () => {
  it("draws each beat as a rounded square", () => {
    const p = { jobs: [job("a", { state: "paid", derived: "done", paid_at: new Date("2026-11-21") }), job("b", { state: "accepted", derived: "running", accepted_at: new Date("2026-11-22") }), job("c")], timeline: [] } as unknown as ProjectView;
    const html = renderToStaticMarkup(<Sequence p={p} tz={tz} />);
    expect(html).toContain("Job a"); expect(html).not.toMatch(DOTS); expect(html).not.toMatch(/size-\[18px\] rounded-full/); expect(seen(html)).not.toMatch(/J-RJ/);
  });
});

describe("the map section, composed as the page draws it", () => {
  const a = job("a", { title: "Lease the unit" }), b = job("b", { title: "Fit-out", derived: "blocked", blockedBy: ["J-RJAAAAA"], waitsOn: ["J-RJAAAAA"], step: 1 });
  const p = { id: "p1", code: "P-RJX", title: "Cafe", isOwner: true, unseen: 0, jobs: [a, b], steps: [[a], [b]], deps: [{ job_id: "b", depends_on_job_id: "a" }], company_id: "c1", company_name: "Harbor Mint", company_handle: "harbor-mint", company_face: null } as unknown as ProjectView;
  const brick = (seq: number, title: string, over: object = {}) => ({ planId: "plan-1", seq, title, price: null, currency: "GBP", after: [], unlocks: [], criteria: ["Three versions"], fieldId: "DS", fieldName: "Design", hue: { solid: "#ff9159", room: "#fde", deep: "#a3522b" }, scope: null, postedJobId: null, jobState: null, jobCode: null, ...over });
  const logo = brick(1, "Logo", { optional: true, ai: { can: true, mode: "full", by: "ai", what: "A logo", aiHours: 1, marketWeeks: 2, work: { id: "w1", state: "done", href: "/studio/plan-1/ai/w1" } } });
  const ws = [{ planId: "plan-1", at: "2026-11-27T10:00:00.000Z", planState: "draft", done: [logo], market: [], bricks: [logo] }] as unknown as Workspace[];
  const draw = (view: "map" | "list") => renderToStaticMarkup(<MapSection p={p} nodes={mapOf(p, ws, tz, { samples: false })} ws={ws} gate={{ ok: true }} listGate={() => ({ ok: true })} canEdit candidates={[]} fields={[]} tz={tz} now={Date.parse("2026-11-27")} view={view} looks={{ a: look }} checks={{ a: [{ text: "Keys", met: true }] }} />);
  it("draws the map's mini bricks on their field's rule with their tags, and lets the owner drag them", () => {
    const html = draw("map");
    expect(html).toContain("Drag a brick onto another to move it."); expect(html).not.toContain("linear-gradient(150deg, #ff9159, #a3522b)");
    expect(html).toContain('class="absolute inset-y-0 left-0 w-[4px]"');
    expect(html).toContain("Logo"); expect(html).toContain("Optional"); expect(seen(html)).not.toMatch(/J-RJ/); expect(html).not.toMatch(DOTS);
  });
  it("prices Pantara AI's piece in credits, never in money; a market brick keeps its price (design/35 cycle 3)", () => {
    // @spec design/35 cycle 3
    const priced = brick(1, "Logo", { price: "30000", ai: { can: true, mode: "full", by: "ai", what: "A logo", aiHours: 1, marketWeeks: 2, work: null, credits: 10 } });
    const market = brick(2, "Print run", { price: "45000", fieldId: "GN", fieldName: "Other work" });
    const ws2 = [{ planId: "plan-1", at: "2026-11-27T10:00:00.000Z", planState: "draft", done: [priced], market: [market], bricks: [priced, market] }] as unknown as Workspace[];
    const nodes = mapOf(p, ws2, tz, { samples: false });
    const of = (t: string) => nodes.find((n) => n.title === t)!;
    expect(of("Logo").price).toBe("10 credits");
    expect(of("Print run").price).toBe("£450");
  });
  it("draws the list as compact rows, each with its field, one state word and its price (design/35, 2026-12-09)", () => {
    const html = draw("list");
    expect(html).toContain('aria-label="Bricks"'); expect(html).toContain("Lease the unit");
    expect(html).not.toContain("Done by Pantara"); expect(html).not.toContain("Who does it"); expect(html).not.toContain("No jobs yet");
    expect(html).not.toMatch(DOTS);
  });
});

describe("Pantara AI working, beside the Bricks heading (user 2026-11-29)", () => {
  it("says how many pieces are being made with a ring of their estimated progress, never full before they finish", async () => {
    const { AiWorking } = await import("../ui/ProjectMap");
    const html = renderToStaticMarkup(<AiWorking n={2} progress={0.42} />);
    expect(html).toContain('role="status"'); expect(html.replace(/<!-- -->/g, "")).toContain("Pantara AI making 2"); expect(html).toContain("42%");
    expect(renderToStaticMarkup(<AiWorking n={1} progress={1.4} />)).toContain("95%");
  });
});


describe("a Pantara AI job whose piece failed (owner 2026-12-03)", () => {
  it("keeps the button that starts it again; a running or finished piece shows none", async () => {
    const { AiSwitch } = await import("@/modules/agent/ui/board/AiSwitch");
    const ai = (state: "running" | "done" | "failed") => ({ can: true, mode: "full" as const, what: null, by: "ai" as const, aiHours: null, marketWeeks: null, work: { id: "w", state, href: "/studio/p" } });
    const html = (state: "running" | "done" | "failed") => renderToStaticMarkup(<AiSwitch bare ai={ai(state)} seq={1} planId="p" quote={<button>Build it</button>} />);
    expect(html("failed")).toContain("Build it");
    expect(html("running")).not.toContain("Build it");
    expect(html("done")).not.toContain("Build it");
  });
});

describe("who is in the project", () => {
  it("counts as invited only the companies still invited: one that declined or left is not", () => {
    // @spec tester 2026-12-12: "1 invited" after the company declined
    const m = (n: string, state: string) => ({ company_id: n, part: "Builds it", state, name: n, handle: n.toLowerCase(), face: null });
    const p = { id: "p", company_name: "Harbor", company_handle: "harbor", company_face: null, isOwner: false, members: [m("Kestrel", "joined"), m("Tess", "left")] } as unknown as ProjectView;
    const html = renderToStaticMarkup(<Companies p={p} gate={() => ({ ok: true })} />);
    expect(html).toContain("2 in it"); expect(html).not.toContain("invited");
    const one = renderToStaticMarkup(<Companies p={{ ...p, members: [...p.members, m("Halide", "invited")] }} gate={() => ({ ok: true })} />);
    expect(one).toContain("1 invited");
  });
});
