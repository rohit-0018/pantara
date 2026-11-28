// For you, ranked as X's published recommender does (client call 2026-11-26, 34:39): engagement weights, network, trust, freshness,
// author diversity.
import { describe, it, expect } from "vitest";
import { rankForYou, scoreOf, type Candidate, type Signals } from "../for-you";

const now = Date.parse("2026-11-28T12:00:00Z");
const h = (hours: number) => new Date(now - hours * 3_600_000);
const post = (id: string, over: Partial<Candidate> = {}): Candidate => ({ id, company_id: `co-${id}`, field_id: null, topic: null, like_count: 0, reply_count: 0, quote_count: 0, created_at: h(1), company_score: 50, ...over });
const signals = (over: Partial<Signals> = {}): Signals => ({ follows: { companies: new Set(), fields: new Set(), tags: new Set() }, worked: new Set(), authorReplied: new Set(), reports: new Map(), viewerCompanyId: "me", now, ...over });

describe("For you", () => {
  it("weighs a reply far above a like, and the author answering in its thread above both, as X's weights do", () => {
    // @spec design/calls/2026-11-26-call-transcript 34:39 · the feed algorithm
    const s = signals({ authorReplied: new Set(["c"]) });
    const liked = scoreOf(post("a", { like_count: 10 }), s); // 1 + 5
    const replied = scoreOf(post("b", { reply_count: 1 }), s); // 1 + 13.5
    const answered = scoreOf(post("c"), s); // 1 + 75
    expect(replied).toBeGreaterThan(liked);
    expect(answered).toBeGreaterThan(replied);
  });

  it("lifts what the reader follows and companies it has worked with; newer beats older; a reported post sinks", () => {
    const s = signals({ follows: { companies: new Set(["co-f"]), fields: new Set(["DS"]), tags: new Set() }, worked: new Set(["co-w"]), reports: new Map([["r", 1]]) });
    const plain = scoreOf(post("p"), s);
    expect(scoreOf(post("f", { company_id: "co-f" }), s)).toBeCloseTo(plain * 2);
    expect(scoreOf(post("d", { field_id: "DS" }), s)).toBeCloseTo(plain * 1.5);
    expect(scoreOf(post("w", { company_id: "co-w" }), s)).toBeCloseTo(plain * 1.3);
    expect(scoreOf(post("old", { created_at: h(37) }), s)).toBeCloseTo(plain / 4, 1); // two half-lives later
    expect(scoreOf(post("r", { like_count: 40 }), s)).toBeLessThan(plain);
  });

  it("spreads one company's posts out: the best of each comes before a company's second", () => {
    const rows = [post("a1", { company_id: "A", like_count: 30 }), post("a2", { company_id: "A", like_count: 29 }), post("a3", { company_id: "A", like_count: 28 }), post("b1", { company_id: "B", like_count: 20 })];
    expect(rankForYou(rows, signals()).map((r) => r.id)).toEqual(["a1", "b1", "a2", "a3"]);
    expect(rankForYou(rows, signals(), 2)).toHaveLength(2);
  });
});
