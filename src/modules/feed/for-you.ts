// The Wire's For you (client call 2026-11-26, 34:39: "for the backend matching, please study Elon Musk… he posted how the algorithm works.
// Incorporate those elements of the algorithm"). Modelled on X's open-sourced home-timeline recommender (twitter/the-algorithm, 2023):
// 1. Candidate sourcing: recent posts, from what the reader's company follows (in-network) and from everyone else (out-of-network).
// 2. Ranking: predicted engagement as a weighted sum, with X's published heavy-ranker weights (a like 0.5, a repost or quote 1, a reply 13.5,
//    the author replying back in its own thread 75, a report -369 as strong negative feedback), times the network the post comes from
//    (followed company, field or topic; a company the reader has done settled work with), times the poster's trust score, times recency.
// 3. Heuristics and filters: author diversity (each further post of a company in the same page counts less), visibility as the Wire reads.
// Nothing is learned or stored: every figure is read from the posts and the record when the page is drawn.

/** X's heavy-ranker weights for each engagement it predicts (the-algorithm-ml, home-mixer scoring), the ones Pantara has a signal for. */
export const WEIGHTS = { like: 0.5, quote: 1, reply: 13.5, authorReplied: 75, report: -369 } as const;
/** Half-life of a post's freshness, in hours. */
export const HALF_LIFE_H = 18;
/** Each further post of the same company in the page is worth this much of the one before (author diversity). */
export const AUTHOR_DECAY = 0.6;

export type Candidate = { id: string; company_id: string; field_id: string | null; topic: string | null; like_count: number; reply_count: number; quote_count: number;
  created_at: Date; company_score: number | null };
export type Signals = { /** companies, fields and tags the reader's company follows */ follows: { companies: Set<string>; fields: Set<string>; tags: Set<string> };
  /** companies the reader's company has done settled work with */ worked: Set<string>; /** posts whose author answered someone in its own thread */ authorReplied: Set<string>;
  /** open reports per post */ reports: Map<string, number>; viewerCompanyId: string | null; now: number };

/** One post's score before author diversity: engagement × network × trust × freshness, never below a small floor so new posts still show. */
export function scoreOf(p: Candidate, s: Signals): number {
  // a report is in the same sum, as X's negative feedback is: one outweighs hundreds of likes, and the post sinks to the floor
  const engagement = Math.max(0.01, 1 + WEIGHTS.like * p.like_count + WEIGHTS.quote * p.quote_count + WEIGHTS.reply * p.reply_count
    + (s.authorReplied.has(p.id) ? WEIGHTS.authorReplied : 0) + WEIGHTS.report * (s.reports.get(p.id) ?? 0));
  const network = s.follows.companies.has(p.company_id) ? 2 : (p.field_id && s.follows.fields.has(p.field_id)) || (p.topic && s.follows.tags.has(p.topic)) ? 1.5
    : s.worked.has(p.company_id) ? 1.3 : 1;
  const trust = 1 + Math.max(0, Math.min(100, p.company_score ?? 0)) / 200; // 1 to 1.5
  const hours = Math.max(0, (s.now - new Date(p.created_at).getTime()) / 3_600_000);
  const fresh = Math.pow(0.5, hours / HALF_LIFE_H);
  return Math.max(engagement * network * trust * fresh, 1e-6);
}

/** Ranked for the reader: scored, then picked best-first with each company's further posts discounted, so one company never fills the page. */
export function rankForYou<T extends Candidate>(rows: T[], s: Signals, limit = 40): T[] {
  const left = rows.map((r) => ({ r, base: scoreOf(r, s) }));
  const shown = new Map<string, number>();
  const out: T[] = [];
  while (out.length < limit && left.length) {
    let best = 0; let bestScore = -1;
    for (let i = 0; i < left.length; i++) {
      const sc = left[i]!.base * Math.pow(AUTHOR_DECAY, shown.get(left[i]!.r.company_id) ?? 0);
      if (sc > bestScore) { bestScore = sc; best = i; }
    }
    const [pick] = left.splice(best, 1);
    out.push(pick!.r);
    shown.set(pick!.r.company_id, (shown.get(pick!.r.company_id) ?? 0) + 1);
  }
  return out;
}
