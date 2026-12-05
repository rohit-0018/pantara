// "Run project"'s quotes (review 2026-11-17): three checks at a time, no more than one run starts, and a refusal keeps what was quoted before it.
import { describe, it, expect, vi, beforeEach } from "vitest";

const quoteAiWork = vi.fn();
vi.mock("@/registry/jobs", () => ({}));
vi.mock("@/modules/studio/acts/plan", () => ({ editRows: vi.fn(), postPlan: vi.fn() }));
vi.mock("@/modules/studio/acts/ai-work", () => ({ quoteAiWork: (i: unknown) => quoteAiWork(i), runAiWorks: vi.fn() }));
vi.mock("@/app/_actions/piece-choice", () => ({ pieceChoice: async () => ({}) })); // reads cookies, which need a request
const { quoteRunAction } = await import("@/app/_actions/project-map");

const PLAN = "0193a5c0-0000-7000-8000-000000000001";
let busy = 0, most = 0;
const quoted = (seq: number) => ({ ok: true, says: "", shows: { quoteId: `q${seq}`, credits: 2, delivers: "a piece" } });
beforeEach(() => { busy = 0; most = 0; quoteAiWork.mockReset(); });
const slow = (answer: (seq: number) => unknown) => quoteAiWork.mockImplementation(async ({ seq }: { seq: number }) => {
  busy++; most = Math.max(most, busy); await new Promise((r) => setTimeout(r, 5)); busy--; return answer(seq);
});

describe("quoting a run", () => {
  it("checks three bricks at a time and quotes only as many as one run starts, counting the rest for the next press", async () => {
    slow(quoted);
    const out = await quoteRunAction({ planId: PLAN, seqs: Array.from({ length: 30 }, (_, i) => i + 1) });
    expect(most).toBe(3);
    expect(quoteAiWork).toHaveBeenCalledTimes(24);
    expect(out).toMatchObject({ ok: true, total: 48, later: 6 });
    if (out.ok) expect(out.quotes.map((q) => q.seq)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });

  it("a rate refusal midway keeps the quotes made and names the bricks left unquoted", async () => {
    let calls = 0;
    slow((seq) => (++calls > 4 ? { ok: false, refused: true, says: "Too many at once; try again in a while.", code: "rate-limited" } : quoted(seq)));
    const out = await quoteRunAction({ planId: PLAN, seqs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.quotes).toHaveLength(4);
    expect(out.quotes.length + out.skipped.length).toBe(10);
    expect(out.skipped.every((s) => s.says.startsWith("Too many"))).toBe(true);
  });

  it("a refusal before any quote is the run's answer", async () => {
    slow(() => ({ ok: false, refused: true, says: "Only an owner or manager can run Pantara AI.", code: "not-allowed" }));
    expect(await quoteRunAction({ planId: PLAN, seqs: [1, 2] })).toEqual({ ok: false, says: "Only an owner or manager can run Pantara AI." });
  });
});
