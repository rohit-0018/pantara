// Where you fit (design/42 C9; client chat 2026-12-03: "when you click on someone's profile it instantly highlights where applicable the verticals:
// user A runs this company, you own a part of a company which makes x parts, this can fit into user A's supply chain ... user A knows someone
// who has built this company 2 months ago, your company could be a client for them"). Read from the fields each company works in and looks
// for, the companies they confirmed work with, and companies new on Pantara. Computed every time from rows; nothing stored.

export type FieldRow = { name: string; kind: string };
export type Partner = { name: string; handle: string; worked: readonly string[]; wanted: readonly string[]; joinedDays?: number };
export type Fit = { kind: "they-supply" | "you-supply" | "overflow" | "through" | "new"; field: string; title: string; line: string; href?: string };

const set = (f: readonly FieldRow[], kind: string) => new Set(f.filter((x) => x.kind === kind).map((x) => x.name));

export const FIT_TITLE: Record<Fit["kind"], string> = {
  "they-supply": "They could supply you", "you-supply": "You could supply them", overflow: "Same field", through: "Through someone they know", new: "New on Pantara",
};

/** What you and they could do together, strongest first, one line a field a kind, at most `max`. */
export function fitsOf(theirName: string, theirs: readonly FieldRow[], yours: readonly FieldRow[], partners: readonly Partner[] = [], newcomers: readonly Partner[] = [], max = 6): Fit[] {
  const [tW, tN, yW, yN] = [set(theirs, "worked"), set(theirs, "wanted"), set(yours, "worked"), set(yours, "wanted")];
  const out: Fit[] = [];
  for (const f of tN) if (yW.has(f)) out.push({ kind: "you-supply", field: f, title: FIT_TITLE["you-supply"], line: `${theirName} is looking for ${f}, which you do: a place in their supply chain.` });
  for (const f of tW) if (yN.has(f)) out.push({ kind: "they-supply", field: f, title: FIT_TITLE["they-supply"], line: `${theirName} works in ${f}, which you are looking for.` });
  for (const p of partners) {
    const need = p.worked.find((f) => yN.has(f));
    if (need) { out.push({ kind: "through", field: need, title: FIT_TITLE.through, line: `${theirName} has worked with ${p.name}, who does ${need}: ask ${theirName} for an introduction.`, href: `/record/${p.handle}` }); continue; }
    const want = p.wanted.find((f) => yW.has(f));
    if (want) out.push({ kind: "through", field: want, title: FIT_TITLE.through, line: `${theirName} has worked with ${p.name}, who needs ${want}: you could be their next supplier.`, href: `/record/${p.handle}` });
  }
  for (const n of newcomers) {
    const age = n.joinedDays !== undefined ? ` ${n.joinedDays < 14 ? "this month" : `${Math.max(1, Math.round(n.joinedDays / 30))} ${Math.round(n.joinedDays / 30) === 1 ? "month" : "months"} ago`}` : "";
    const sells = n.worked.find((f) => yN.has(f));
    const buys = n.wanted.find((f) => yW.has(f));
    if (sells) out.push({ kind: "new", field: sells, title: FIT_TITLE.new, line: `${theirName} knows ${n.name}, started on Pantara${age}, doing ${sells}: you could be one of its first clients.`, href: `/record/${n.handle}` });
    else if (buys) out.push({ kind: "new", field: buys, title: FIT_TITLE.new, line: `${theirName} knows ${n.name}, started on Pantara${age}, which needs ${buys}: a joint venture or a first contract.`, href: `/record/${n.handle}` });
  }
  for (const f of tW) if (yW.has(f)) out.push({ kind: "overflow", field: f, title: FIT_TITLE.overflow, line: `You both work in ${f}: a partner when one of you has too much on.` });
  const seen = new Set<string>();
  return out.filter((x) => { const k = `${x.kind}:${x.field}:${x.href ?? ""}`; return seen.has(k) ? false : (seen.add(k), true); }).slice(0, max);
}
