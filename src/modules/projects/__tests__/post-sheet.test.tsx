// @spec design/35 · 2026-12-09 · the confirm-before-post sheet: one row per Market brick, the one button names what it does, nothing runs without it
import { describe, it, expect, vi } from "vitest";
import { withFee } from "@/core/money";
import { renderToStaticMarkup } from "react-dom/server";

const seen: string[] = [];
const edited: unknown[] = [];
const posts: { hold?: string; __to?: unknown }[] = [];
const laters: { seqs: number[]; hold?: string; __to?: unknown }[] = [];
vi.mock("@/modules/companies/queries", () => ({ companyIdFromHandleOrId: async (v: string) => (v.replace("@", "") === "kestrel" ? "c1" : null) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runWithEditsAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/modules/studio/acts/plan", () => ({
  editRows: async (i: { set: unknown[] }) => { seen.push("edit"); edited.push(i.set); return seen.includes("refuse") ? { ok: false, says: "Row 2: The deadline must be in the future." } : { ok: true, says: "Saved", n: i.set.length, shows: { at: "t-after-save" } }; },
  postPlan: async (i: { hold?: string }) => { const no = seen.includes("refusePost"); seen.push("post"); posts.push(i); return no ? { ok: false, says: "That is your own company." } : { ok: true, says: "Posted" }; }, addBrick: vi.fn(),
  postAfterAi: async (i: { seqs: number[]; hold?: string }) => { seen.push("later"); laters.push(i); return { ok: true, says: "Held." }; },
}));
vi.mock("@/modules/studio/acts/ai-work", () => ({ quoteAiWork: vi.fn(), runAiWorks: async () => { seen.push("run"); return { ok: true, says: "Started" }; } }));
vi.mock("@/app/_actions/piece-choice", () => ({ pieceChoice: async () => ({}) }));
vi.mock("@/modules/projects/acts/look", () => ({ lookBrick: vi.fn() }));
vi.mock("@/modules/jobs/acts/look", () => ({ look: vi.fn() }));

import { PostSheet, sheetEdits, lineOf, goesTo, TICK, type SheetRow } from "../ui/PostSheet";

const row = (seq: number, title: string, o: Partial<SheetRow> = {}): SheetRow => ({ seq, title, field: "Legal", hue: "#7c5cff", price: "60000", currency: "GBP", scope: "Forming the company.", criteria: ["Certificate in hand", "Owners listed"], due: "2031-01-15", waits: false, ...o });
const draw = (market: SheetRow[], ai = { titles: ["Market research", "Supply plan"], credits: 50 }) => renderToStaticMarkup(<PostSheet open={false} onClose={() => {}} market={market} unpriced={[{ seq: 9, title: "Money raise", field: "Capital", hue: "#000" }]} ai={ai} busy={false} says={null} onConfirm={() => {}} />);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

describe("the confirm-before-post sheet", () => {
  const html = draw([row(2, "Company set-up"), row(3, "Legal view", { price: "400000" })]);
  it("is a modal dialog with one folding row per Market brick, scope, checks, due date and price", () => {
    expect(html).toContain("<dialog");
    expect(html.match(/<details/g)).toHaveLength(2);
    expect(html.match(/<details[^>]*\sopen=""/g)).toHaveLength(1); // the first is open
    expect(html).toContain("What they hand over");
    expect(html).toContain("Done means");
    expect(html.match(/type="date"/g)).toHaveLength(2);
    expect(html).toContain("If you dispute:");
    expect(text(html)).toMatch(/the £600 stays held and a Pantara operator decides against these 2 checks/);
  });
  it("leaves an unpriced brick out, dashed, and names the credits for Pantara AI on one line", () => {
    expect(html).toMatch(/border-dashed[^>]*>.*Money raise/s);
    expect(text(html)).toContain("Needs a price, so it stays out of this post");
    expect(text(html)).toContain("50 credits");
    expect(text(html)).toContain("Market research, Supply plan.");
  });
  it("has one button that says exactly what it does", () => {
    expect(text(html)).toContain("Post 2 jobs · £5,152 with Pantara&#x27;s fee and start 2 pieces with Pantara AI (50 credits)");
    expect(text(draw([row(2, "Company set-up")], { titles: [], credits: 0 }))).toContain("Post 1 job · £672 with Pantara&#x27;s fee"); // £600 and 12% on top (QA 18 Dec H8)
    expect([withFee(60000n, "USDC"), withFee(60000n, "USDC", "none")]).toEqual([60000n, 67200n]); // USDC in escrow has no fee on top; paid outside Pantara it does
    const mixed = text(draw([row(2, "Company set-up"), row(3, "Token audit", { currency: "USDC" })], { titles: [], credits: 0 }));
    expect(mixed).toMatch(/Post 2 jobs · £672 \+ [\d,.]+ USDC with Pantara&#x27;s fee/); // one figure per currency, never USDC counted as pounds (QA 18 Dec F2)
    expect(text(draw([], { titles: ["Market research"], credits: 25 }))).toContain("Start 1 piece with Pantara AI (25 credits)");
    expect(draw([], { titles: ["Market research"], credits: 25 })).toMatch(/<h2[^>]*>Start 1 piece<\/h2>/); // the sheet's title says what it starts (QA 15 Dec L-P5)
  });
});

describe("the sheet's one press (runWithEditsAction)", () => {
  it("saves the edited lines first, then runs and posts as confirmed; a refused edit stops everything", async () => {
    const { runWithEditsAction } = await import("@/app/_actions/project-map");
    void runWithEditsAction; // mocked above for the UI; the real one is loaded below
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    seen.length = 0;
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 2, price: "750", due: "2031-01-15", criteria: ["A"] }], quoteIds: ["q1"], post: [2] })).toMatchObject({ ok: true });
    expect(seen).toEqual(["edit", "run", "post"]);
    seen.length = 0; seen.push("refuse"); seen.length = 1;
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 2, due: "2020-01-01" }], quoteIds: ["q1"], post: [2] })).toMatchObject({ ok: false, says: expect.stringMatching(/future/) });
    expect(seen).toEqual(["refuse", "edit"]); // nothing ran, nothing posted
    seen.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [2] });
    expect(seen).toEqual(["post"]); // an unedited post sends no edit
  });
});

describe("what the sheet sends (#59 review 2026-12-10)", () => {
  it("a row with no due date of its own sends the date shown; one with its own sends only a change", () => {
    const est = row(2, "Company set-up", { dueSet: false }), own = row(3, "Legal view", { dueSet: true });
    expect(sheetEdits([est, own], lineOf)).toEqual([{ seq: 2, due: "2031-01-15", estimate: true }]);
    expect(sheetEdits([own], (r) => ({ ...lineOf(r), due: "2031-02-01" }))).toEqual([{ seq: 3, due: "2031-02-01" }]);
  });
  it("an edit to a market row held for Pantara AI is saved too, though it posts later", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    seen.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 4, price: "900" }], quoteIds: ["q1"], post: [], hold: [4] });
    expect(seen[0]).toBe("edit");
    seen.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 5, price: "900" }], quoteIds: ["q1"], post: [2], hold: [4] });
    expect(seen).not.toContain("edit"); // a row the sheet did not show is never edited
  });
});

describe("when the money is held (status report 2026-12-11, B03)", () => {
  it("is asked once for the jobs going to the Market, held when taken unless changed, and reaches the post", async () => {
    const html = draw([row(2, "Company set-up")]);
    expect(html).toContain("When your money is held");
    expect(html).toMatch(/<option value="on_accept" selected="">/);
    expect(html.match(/<option value="(on_accept|on_post|none)"/g)).toHaveLength(3);
    expect(draw([])).not.toContain("When your money is held"); // Pantara AI's alone are paid in credits
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    posts.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [2], heldWhen: "on_post" });
    laters.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [], hold: [4], heldWhen: "none" });
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [], hold: [4], heldWhen: "free money" });
    expect(posts.map((x) => x.hold)).toEqual(["on_post"]);
    expect(laters.map((x) => x.hold)).toEqual(["none", undefined]); // the rows held for Pantara AI keep the choice for the server's post
  });
  it("a job only a licensed company may take says so before it is posted (B20)", () => {
    expect(text(draw([row(2, "Legal view", { licence: "sra" })]))).toContain("Only a company with a confirmed SRA licence can take this.");
    expect(text(draw([row(2, "Company set-up")]))).not.toContain("licence can take this");
  });
});

describe("a run of held rows only (QA 2026-12-10 #6)", () => {
  it("says the held row posts after its Pantara AI piece, never that it posts now", () => {
    const t = text(draw([row(4, "Shop fit-out", { waits: true, price: "41100" })], { titles: [], credits: 0 }));
    expect(t).toContain("Save 1 job for after Pantara AI");
    expect(t).not.toContain("Post 1 job");
    expect(t).toContain("Nothing goes to the Market now. A job after Pantara AI posts when its piece is done");
    expect(t).not.toContain("as soon as it posts");
  });
  it("a held row whose piece nobody started says it needs that piece started", () => {
    const t = text(draw([row(4, "Shop fit-out", { waits: true, stalled: true })], { titles: [], credits: 0 }));
    expect(t).toContain("needs its Pantara AI piece started");
    expect(t).not.toContain("posts when its piece is done");
  });
  it("saves and succeeds, so the sheet closes, with nothing run or posted", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    seen.length = 0;
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 4, price: "411" }], quoteIds: [], post: [], hold: [4] })).toMatchObject({ ok: true, says: "Your changes were saved. Nothing went to the Market yet. Held." });
    expect(seen).toEqual(["edit", "later"]); // handed to the server, which posts it once its piece is done (client checklist 2026-12-14)
  });
  it("the sheet's fields keep their 44px phone height over the unlayered base input height (QA 2026-12-12 #40)", () => {
    const html = draw([row(4, "Shop fit-out")], { titles: [], credits: 0 });
    const inputs = [...html.matchAll(/<(input|select)\b[^>]*class="([^"]*)"/g)].filter((m) => !/type="(checkbox|radio|hidden)"/.test(m[0]));
    expect(inputs.length).toBeGreaterThan(0);
    for (const m of inputs) expect(m[2]).toContain("min-h-11!");
  });
  it("a shown estimate alone is no change of the member's, so nothing claims it was saved (QA 2026-12-12 #39)", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 4, due: "2031-01-15", estimate: true }], quoteIds: [], post: [], hold: [4] })).toMatchObject({ ok: true, says: "Nothing went to the Market yet. Held." });
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 4, due: "2031-01-15" }], quoteIds: [], post: [], hold: [4] })).toMatchObject({ says: "Your changes were saved. Nothing went to the Market yet. Held." });
  });
  it("a refused post claims a save only when the member changed a line (QA 2026-12-12 #39)", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    const run = (edits: { seq: number; due?: string; title?: string; estimate?: boolean }[]) => { seen.length = 0; seen.push("refusePost"); return real.runWithEditsAction({ planId: "p", at: "t", edits, quoteIds: [], post: [4] }); };
    expect(await run([{ seq: 4, due: "2031-01-15", estimate: true }])).toMatchObject({ ok: false, says: "That is your own company." });
    expect(await run([{ seq: 4, due: "2031-01-15" }])).toMatchObject({ says: "Your changes were saved; nothing went out: That is your own company." });
    expect(await run([{ seq: 4, due: "2031-01-15", estimate: true, title: "New title" }])).toMatchObject({ says: expect.stringContaining("Your changes were saved") });
    expect(await run([{ seq: 4, due: "2031-01-15", estimate: true }])).toMatchObject({ ok: false, at: "t-after-save" }); // the sheet presses again from the saved version (F1)
    seen.length = 0;
  });
  it("knows a held row is stalled only when no piece it waits on is being made or starting", async () => {
    const { stalledHeld } = await import("../ui/map-model");
    const ai = (state: string | null) => ({ by: "ai", mode: "full", can: true, work: state ? { state } : null });
    const piece = { seq: 1, after: [], postedJobId: null, capital: null, price: null, ai: ai(null) }, held = { seq: 2, after: [{ seq: 1 }], postedJobId: null, capital: null, price: "100", ai: null };
    const bricks = [piece, held] as never[];
    expect(stalledHeld(bricks, 2)).toBe(true);
    expect(stalledHeld(bricks, 2, [1])).toBe(false);
    const running = [{ ...piece, ai: ai("running") }, held] as never[];
    expect(stalledHeld(running, 2)).toBe(false);
  });
});

describe("the sheet edits the title and what is handed over (QA 2026-12-10 #9)", () => {
  it("draws both as fields and sends only what changed", () => {
    const html = draw([row(2, "Company set-up")]);
    expect(html).toMatch(/Title<input[^>]*value="Company set-up"/);
    expect(html).toMatch(/What they hand over<textarea[^>]*>Forming the company\.<\/textarea>/);
    const r = row(2, "Company set-up", { dueSet: true });
    expect(sheetEdits([r], (x) => ({ ...lineOf(x), title: " Register the company ", scope: "The certificate of incorporation." }))).toEqual([{ seq: 2, title: "Register the company", scope: "The certificate of incorporation." }]);
    expect(sheetEdits([r], (x) => ({ ...lineOf(x), scope: "  " }))).toEqual([{ seq: 2, scope: null }]);
    expect(sheetEdits([r], lineOf)).toEqual([]);
  });
  it("passes them to the plan's own edit", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    seen.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 2, title: "Register the company", scope: "The certificate." }], quoteIds: [], post: [2] });
    expect(seen).toEqual(["edit", "post"]);
    expect(edited.at(-1)).toEqual([{ seq: 2, title: "Register the company", scope: "The certificate." }]);
  });
});

describe("who gets each job (client call 2026-12-07, brick routes)", () => {
  it("starts on the Market and offers one company, and a society only to a member of one", () => {
    const html = draw([row(2, "Company set-up")]);
    expect(html).toMatch(/Who gets it<select[^>]*><option value="" selected="">Anyone on the Market<\/option><option value="company">One company<\/option><\/select>/);
    const inOne = renderToStaticMarkup(<PostSheet open={false} onClose={() => {}} market={[row(2, "Company set-up")]} unpriced={[]} ai={{ titles: [], credits: 0 }} rooms={[{ id: "r1", name: "Builders" }]} busy={false} says={null} onConfirm={() => {}} />);
    expect(inOne).toContain('<optgroup label="Only a society"><option value="r1">Builders</option></optgroup>');
  });
  it("draws each folded row's recipient when one job is routed and one is not (QA 2026-12-14 C review)", async () => {
    vi.resetModules();
    vi.doMock("react", async () => { const R = await vi.importActual<typeof import("react")>("react"); let n = 0; return { ...R, useState: (v: unknown) => R.useState(n++ === 2 ? { 2: { seq: 2, kind: "company", to: "kestrel" } } : v) }; });
    const { PostSheet: Sheet } = await import("../ui/PostSheet");
    const html = renderToStaticMarkup(<Sheet open={false} onClose={() => {}} market={[row(2, "Company set-up"), row(3, "Legal view")]} unpriced={[]} ai={{ titles: [], credits: 0 }} busy={false} says={null} onConfirm={() => {}} />);
    vi.doUnmock("react"); vi.resetModules();
    const legal = text(html.slice(html.indexOf("Legal view"))), setUp = text(html.slice(html.indexOf("Company set-up"), html.indexOf("Legal view")));
    expect(setUp).toContain("· Only @kestrel");
    expect(legal.slice(0, legal.indexOf("Due"))).toContain("· Anyone on the Market");
  });
  it("names the Market on each folded row once any job goes elsewhere, so none posts there unseen (QA 2026-12-14 C)", () => {
    expect(goesTo(undefined, [])).toBeNull();
    expect(goesTo(undefined, [], true)).toBe("Anyone on the Market");
    expect(goesTo({ seq: 2, kind: "company", to: "kestrel" }, [], true)).toBe("Only @kestrel");
  });
  it("stops before anything is saved or spent when no company has the handle, and reaches the post when one does", async () => {
    const real = await vi.importActual<typeof import("@/app/_actions/project-map")>("@/app/_actions/project-map");
    seen.length = 0; posts.length = 0;
    expect(await real.runWithEditsAction({ planId: "p", at: "t", edits: [{ seq: 2, price: "9" }], quoteIds: ["q1"], post: [2], routes: [{ seq: 2, kind: "company", to: "@nobody" }] })).toMatchObject({ ok: false, code: "no-company", says: expect.stringContaining("@nobody") });
    expect(seen).toEqual([]);
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [2, 3], routes: [{ seq: 2, kind: "company", to: "@kestrel" }, { seq: 3, kind: "society", to: "r1" }] });
    laters.length = 0;
    await real.runWithEditsAction({ planId: "p", at: "t", edits: [], quoteIds: [], post: [], hold: [4], routes: [{ seq: 4, kind: "company", to: "kestrel" }] });
    expect(posts.map((x) => x.__to)).toEqual([[{ seq: 2, companyId: "c1" }, { seq: 3, societyId: "r1" }]]);
    expect(laters.map((x) => x.__to)).toEqual([[{ seq: 4, companyId: "c1" }]]);
  });
});

describe("the tick on the confirm sheet (Checklist 54)", () => {
  // @spec Checklist 54 · checklist, deliverables, measures of success, price and deadline, each editable; the owner ticks before anything posts
  it("shows how success is measured and the access needed, and the one button waits for the tick", () => {
    const html = draw([row(2, "Company set-up", { measures: ["Registered within a week"], access: ["Your website's admin or hosting login"] })]);
    for (const w of ["How success is measured", "Registered within a week", "Add a measure", "Before they start, they", "Your website&#x27;s admin or hosting login", TICK.replace(/'/g, "&#x27;")]) expect(html, w).toContain(w);
    expect(html).toMatch(/<input type="checkbox"[^>]*\/><span>I&#x27;ve checked these/);
    expect(html).toMatch(/<button type="button" disabled=""[^>]*>Post 1 job/);
  });
  it("sends the measures the owner changed, and none when they took every suggestion out", () => {
    const r = row(2, "Company set-up", { measures: ["Registered within a week"] });
    expect(sheetEdits([r], (x) => ({ ...lineOf(x), measures: ["Registered within five days", " "] }))).toEqual([{ seq: 2, measures: ["Registered within five days"] }]);
    expect(sheetEdits([r], (x) => ({ ...lineOf(x), measures: [] }))).toEqual([{ seq: 2, measures: [] }]);
    expect(sheetEdits([r], lineOf)).toEqual([]);
  });
});
