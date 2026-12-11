// What a cut rests on (QA 2026-11-14): the member's answers reach the cut verbatim, every answer is accounted for, every reason points at a real
// answer and a job the plan still has, templates guide the model instead of replacing it, and only rows that are not work are dropped.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { normaliseCut, aiMode } from "../cut";
import { parseDecomposition, cutMessage, basisOf, claudeEngine } from "../claude";
import { JOB_TYPES } from "../../../../db/seed/system/fields";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { _resetEnvForTests } from "../../env";
import type { BriefItem, CutTemplate, Registry } from "../../ports/engine";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: true }));
const gap = (seq: number, field: string, title: string, o: Record<string, unknown> = {}) => ({ seq, typeCode: "", gap: true, field, title, dependsOn: [], ...o });
const brief: BriefItem[] = [
  { q: "What cuisine?", a: "Casual bistro", state: "answered" },
  { q: "Do you have premises?", a: "I don't know", state: "unknown" },
  { q: "How many seats?", a: "", state: "skipped" },
  { q: "Alcohol?", a: "Yes, full licence", state: "answered" },
];

describe("the cut's message", () => {
  it("is the objective alone when nothing else is given", () => {
    expect(cutMessage({ objective: "A cafe in Central London" })).toBe("A cafe in Central London");
  });

  it("numbers every question with the member's own answer and leaves the rest to stated assumptions", () => {
    const m = cutMessage({ objective: "A restaurant", brief, budget: { amount: 50000, currency: "GBP" }, currency: "GBP", maxRows: 9 });
    expect(m).toContain("1. What cuisine?\n   Answer: Casual bistro");
    expect(m).toMatch(/2\. Do you have premises\?\n {3}Answer: \(the member does not know: choose what is usual/);
    expect(m).toMatch(/3\. How many seats\?\n {3}Answer: \(not answered: choose what is usual/);
    expect(m).toContain("The member's budget for all of this work: 50,000 GBP.");
    expect(m).toContain("Write every estimate in GBP.");
    expect(cutMessage({ objective: "A candle shop", currency: "EUR" })).toContain("assume one that uses EUR"); // never England and Wales beside euros (live QA 2026-12-11 #26)
    expect(m).toContain("at most 9 jobs from one brief");
  });

  it("says when no budget was given once questions were asked", () => {
    expect(cutMessage({ objective: "A restaurant", brief })).toContain("The member gave no budget figure.");
  });

  it("carries a written-up plan for similar work as data, not as the answer", () => {
    const t = CUT_TEMPLATES[0] as CutTemplate;
    const m = cutMessage({ objective: "x" }, t);
    expect(m).toMatch(/A written-up plan for similar work, a starting point and not a rule/);
    expect(m).toContain(t.rows[0]!.title);
  });
});

describe("the basis", () => {
  it("gives every answered question its one entry, in order, adding one the model left out", () => {
    const b = basisOf({ summary: "A small bistro.", answers: [{ answer: 4, effect: "A full licence adds the premises licence.", rows: [2] }], assumptions: [], leftOut: [] }, brief, new Map([[1, 1], [2, 2]]));
    expect(b.answers).toEqual([{ answer: 1, effect: "This answer did not change the jobs.", rows: [] }, { answer: 4, effect: "A full licence adds the premises licence.", rows: [2] }]);
  });

  it("ignores an entry for a question the member did not answer, or one that does not exist", () => {
    const b = basisOf({ answers: [{ answer: 2, effect: "x.", rows: [] }, { answer: 9, effect: "y.", rows: [] }], assumptions: [], leftOut: [] }, brief, new Map());
    expect(b.answers.map((a) => a.answer)).toEqual([1, 4]);
  });

  it("drops any sentence that argues the count of jobs", () => {
    const b = basisOf({ summary: "Ten jobs because each is a trade. A bistro opened from an empty unit.", answers: [], assumptions: [{ about: "City", assumed: "One more would split the fit-out. A UK town outside London.", change: "Tell me the city.", rows: [] }], leftOut: [] }, [], new Map());
    expect(b.summary).toBe("A bistro opened from an empty unit.");
    expect(b.assumptions[0]!.assumed).toBe("A UK town outside London.");
  });
});

describe("the basis agrees with the rows (QA 2026-11-14)", () => {
  it("takes an answer's jobs from the jobs whose reasons cite it, and drops left-out work that is in the plan", () => {
    const rows = [{ seq: 1, title: "Kitchen fit-out", from: [{ source: "answer" as const, answer: 1, text: "A bistro kitchen." }] }, { seq: 2, title: "Brand identity", from: [] }];
    const b = basisOf({ answers: [{ answer: 1, effect: "A bistro shapes the kitchen.", rows: [2] }, { answer: 4, effect: "No alcohol.", rows: [] }], assumptions: [], leftOut: [{ what: "Brand identity", because: "x." }, { what: "A website", because: "Not asked for." }] }, brief, new Map([[1, 1], [2, 2]]), rows);
    expect(b.answers[0]).toMatchObject({ answer: 1, rows: [1] });
    expect(b.leftOut).toEqual([{ what: "A website", because: "Not asked for." }]);
  });

  it("tells the cut which options the member was shown and did not pick", () => {
    expect(cutMessage({ objective: "A restaurant", brief: [{ q: "Extras?", a: "Website", state: "answered", offered: ["Signage", "Delivery apps"] }] })).toContain("   Offered and not picked: Signage; Delivery apps");
  });
});

describe("a model cut's reasons", () => {
  it("follow each job to its final number when rows are dropped or reordered", () => {
    const out = parseDecomposition({ trade: "", title: "", refusal: "", summary: "A bistro.", leftOut: [], rows: [
      gap(1, "CT", "Kitchen fit-out", { dependsOn: [3], from: [{ source: "answer", answer: 1, text: "A bistro kitchen." }] }),
      gap(2, "GN", "Restaurant opened", { from: [{ source: "goal", answer: 0, text: "x" }] }),
      gap(3, "LE", "Lease of the unit", { from: [{ source: "answer", answer: 2, text: "You did not know, so I assumed a unit is leased." }] }),
    ], answers: [{ answer: 1, effect: "A bistro shapes the kitchen.", rows: [1, 2] }], assumptions: [{ about: "Premises", assumed: "A leased unit.", change: "Tell me if you own it.", rows: [3] }] }, registry, brief);
    expect(out!.rows.map((r) => r.title)).toEqual(["Lease of the unit", "Kitchen fit-out"]); // the milestone goes; the lease comes first
    expect(out!.rows[0]!.from).toEqual([{ source: "assumption", answer: 0, text: "You did not know, so I assumed a unit is leased." }]); // an unanswered question is an assumption
    expect(out!.basis!.answers[0]).toMatchObject({ answer: 1, rows: [2] }); // job 1 is job 2 now, and the dropped milestone is gone
    expect(out!.basis!.assumptions[0]!.rows).toEqual([1]);
    expect(out!.why).toBe("A bistro.");
    expect(out!.assumed).toBe("A leased unit.");
  });
});

describe("only rows that are not work are dropped (QA 2026-11-14)", () => {
  it("keeps work whose title only mentions an outcome, a reserve or a palette", () => {
    const titles = (rows: unknown[]) => normaliseCut(rows, registry).map((r) => r.title);
    expect(titles([gap(1, "IN", "Go-live support for the app"), gap(2, "GR", "Grand opening event"), gap(3, "GN", "Website goes live")])).toEqual(["Go-live support for the app", "Grand opening event"]);
    expect(titles([gap(1, "GN", "Cash float and till set-up"), gap(2, "GN", "Contingency reserve")])).toEqual(["Cash float and till set-up"]);
    expect(titles([gap(1, "PR", "Liquidity pool opened on Raydium"), gap(2, "SC", "Bug bounty goes live"), gap(3, "IN", "Load testing for launch day")])).toEqual(["Liquidity pool opened on Raydium", "Bug bounty goes live", "Load testing for launch day"]);
    expect(titles([gap(1, "GN", "Shop opened"), gap(2, "GR", "First month of marketing", { dependsOn: [1] })])).toEqual(["Shop opened", "First month of marketing"]); // something waits on it: it is work
    expect(titles([gap(1, "DS", "Brand identity"), gap(2, "CT", "Interior paint colours"), gap(3, "DS", "Brand colours and typography")])).toEqual(["Brand identity", "Interior paint colours"]);
  });
});

describe("a preview is a web page", () => {
  it("is never offered for a sign, a native app or a game (QA 2026-11-14)", () => {
    expect(aiMode("FE", "Website with menu and bookings")).toBe("preview");
    for (const t of ["Shop sign made and fitted", "Native iOS and Android app", "Puzzle game app"]) expect(aiMode("FE", t)).toBeNull();
  });
});

describe("a written-up trade with a model behind it", () => {
  const sse = (text: string) => new Response([{ type: "message_start", message: { usage: { input_tokens: 5 } } }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "content_block_stop", index: 0 }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 9 } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200 });
  beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "sk-test"); vi.stubEnv("ENGINE_DAILY_TOKENS", "0"); _resetEnvForTests(); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); _resetEnvForTests(); });

  it("is handed to the model as a starting point, never returned in place of the member's answers", async () => {
    const t = CUT_TEMPLATES.find((x) => x.rows.length > 2)! as CutTemplate;
    const fetch = vi.fn(async () => sse(JSON.stringify({ trade: "x", title: "Fitted", refusal: "", summary: "Fitted to you.", answers: [], assumptions: [], leftOut: [], rows: [gap(1, "GN", "One fitted job", { from: [] })] }))); vi.stubGlobal("fetch", fetch);
    const r = await claudeEngine.decompose({ objective: t.title, brief, registry, templates: [{ ...t, source: "platform" }], fields: [] });
    expect(r).toMatchObject({ outcome: "answered", path: "model", rows: [{ title: "One fitted job" }] });
    const sent = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body)) as { messages: { content: string }[]; stream: boolean; output_config: { effort: string } };
    expect(sent.messages[0]!.content).toContain(t.rows[0]!.title);
    expect(sent).toMatchObject({ stream: true, output_config: { effort: "medium" } });
  });

  it("treats a stream that fails for want of credit as the model out of reach, not a crash", async () => {
    const dry = () => new Response([{ type: "message_start", message: { usage: { input_tokens: 5 } } }, { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." } }].map((f) => `data: ${JSON.stringify(f)}\n\n`).join(""), { status: 200 });
    vi.stubGlobal("fetch", vi.fn(async () => dry()));
    await expect(claudeEngine.decompose({ objective: "Open a restaurant", registry, templates: [], fields: [] })).resolves.toMatchObject({ outcome: "error", reason: "model-out" });
  });

  it("says the model is out of reach instead of cutting from a near template when it stays down", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetch = vi.fn(async () => new Response("overloaded", { status: 529 })); vi.stubGlobal("fetch", fetch);
    const r = await claudeEngine.decompose({ objective: "Open a restaurant", registry, templates: [], fields: [] });
    vi.useRealTimers();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(r).toMatchObject({ outcome: "error", reason: "model-out" });
  });
});
