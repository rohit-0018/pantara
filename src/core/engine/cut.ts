// The one shape a cut has, whichever path made it (design/19). Templates are written in it, the model is made to answer in it,
// and normaliseCut() is the only door into a plan: unknown job types out, numbering dense, every dependency earlier and acyclic.
import type { CutRow, Registry } from "../ports/engine";

/** The order work happens in. A cut lists its rows ground → build → verify → ship; a row never waits on a later phase. */
export const PHASES = ["ground", "build", "verify", "ship"] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_WORDS: Record<Phase, string> = {
  ground: "what must exist before anything is built: the entity, the opinion, the identity, the schedule",
  build: "the thing itself, made",
  verify: "proof it holds: review, invariants, simulation, measurement",
  ship: "put in front of people, with a way back",
};

/** What Pantara AI can make itself (client call 2026-11-07): text deliverables or SVG graphics only. */
export const AI_KINDS = ["brand identity", "logo concept", "tokenomics", "token image concept", "signage concept", "research report", "supplier research", "marketing plan", "copy", "website preview"] as const;
/** The one kind that rides beside a market row instead of replacing it: a clickable HTML preview for the developer (user direction 2026-11-08). */
export const PREVIEW_KIND = "website preview";
export type AiKind = (typeof AI_KINDS)[number];
const AI_WORDS: [RegExp, AiKind][] = [[/\blogo\b/i, "logo concept"], [/\b(brand identity|branding|brand guide(lines)?|brand book|visual identity)\b/i, "brand identity"], [/\btoken (image|art|icon|picture|mark)\b/i, "token image concept"],
  [/\btokenomics|token (supply|model|economics|design)\b/i, "tokenomics"], [/\bsign(age|s)?\b/i, "signage concept"], [/\bsuppliers?\b/i, "supplier research"],
  [/\bmarketing plan|go-to-market|launch plan\b/i, "marketing plan"], [/\b(copywriting|copy for|marketing copy|website words|wording)\b/i, "copy"], [/\b(research report|market research|market study|desk research|competitor research|survey of)\b/i, "research report"]];
/** The fields whose work Pantara AI can make as text or a drawing (db/seed/system/fields.ts): Design, Research & Data, Growth, Mechanism &
 *  Tokenomics and Other work. Building, code, infrastructure, legal, licensed, audit and capital work never (QA 2026-11-08: a shop website was marked AI). */
export const AI_FIELDS = new Set(["DS", "RS", "GR", "TK", "GN"]);
/** Real builds Pantara AI never touches, not even with a preview. */
const HARD_BUILDS = /\b(back[- ]?ends?|apis?|databases?|smart contracts?|contracts?|fit-?outs?|kitchens?|premises|install\w*|servers?|hosting|infrastructure|lease|plumbing|wiring|construction)\b/i;
/** Screens a developer builds on the market, which Pantara AI can preview as clickable HTML. */
const SCREENS = /\b(web ?sites?|web ?pages?|landing pages?|apps?|shops?|online stores?|e-?commerce|carts?|portals?|dashboards?|front[- ]?ends?)\b/i;
const SCREEN_FIELDS = new Set(["FE", ...AI_FIELDS]);
/** How Pantara AI can help with a row: "full" makes the row itself, "preview" makes a clickable preview beside a market build, null never.
 *  The one rule for the cut, the board, setBy and running the work; the work's own feasibility check comes before any charge (L4). */
export function aiMode(field: string, title: string): "full" | "preview" | null {
  if (HARD_BUILDS.test(title)) return null;
  if (SCREENS.test(title)) return SCREEN_FIELDS.has(field) ? "preview" : null;
  return AI_FIELDS.has(field) && !/\b(build(?:ing)?|software|code|platforms?)\b/i.test(title) ? "full" : null;
}
/** Whether Pantara AI can make the row itself (the Market / Pantara AI switch). */
export const aiAllowed = (field: string, title: string) => aiMode(field, title) === "full";
/** Pure and deterministic: the kind of AI-able work a title names, for rows no model marked (templates, the rules engine). */
export function aiKindOf(title: string, field: string): AiKind | null {
  const mode = aiMode(field, title);
  if (mode === "preview") return PREVIEW_KIND;
  if (!mode) return null;
  return AI_WORDS.find(([re]) => re.test(title))?.[1] ?? null;
}

const VISUAL_KINDS = new Set<string>(["brand identity", "logo concept", "token image concept", "signage concept"]);
/** What Pantara AI hands over for a kind, as the checks a poster makes (the AI work engine's deliverable, client call 2026-11-07). */
export function aiCriteria(kind: string): string[] {
  if (VISUAL_KINDS.has(kind)) return [`A colour ${kind === "signage concept" ? "signage" : "mark"} as SVG, with a black-and-white version`, "A palette with hex codes and a type pairing", "A short guide on using it, downloadable with the SVG and PNG files"];
  return [`A written ${kind} covering what the scope names`, "Every market figure in it names its source", "Downloadable as a document"];
}

export const LIMITS = { rows: 24, title: 160, scope: 600, criteria: 5, criterion: 200 } as const;
/** What the cut is asked for (client call 2026-11-03, "simple bricks"); LIMITS stay the hard ceilings a hand edit or a template may reach. */
export const SIMPLE = { titleWords: 7, criteria: 3, rows: 8 } as const;

/** The rules every cut follows; the model reads this verbatim, a template author reads it in design/19. */
export const FORMAT_RULES = `A cut is a list of discrete jobs, each one thing a supplier could be paid for on its own.
Each row has: seq (1, 2, 3 … in the order the work happens), typeCode (one from the registry, exactly), title (what is delivered, as a noun phrase, no verb at the front), phase (ground | build | verify | ship), scope (one or two short sentences: what is in and what is out), criteria (two or three lines, each a check the poster can make when it is handed over: a number, a document, a passing run, a signed thing), dependsOn (the seqs it cannot start before; only earlier rows).
Keep every brick simple: write for a business owner, not a specialist. A title is at most ${SIMPLE.titleWords} everyday words ("Security audit of the contracts", "Company set-up in the UK", "Landing page with a waitlist"); no jargon, no figures, no qualifiers a newcomer would have to look up. The scope and checks may name the technical detail; the title never does. When the examples are written in specialist words, keep their shape and write plainer.
Rows run ground → build → verify → ship; the phases are an order, not a quota: a plan needs no verify or ship row unless the objective asks for one or plainly cannot be done safely without it (a contract audit, a regulated filing). Verification rows depend on the rows they verify. A ship row depends on the verification that clears it.
Only rows the objective names or cannot be done without: never pad a plan with checks, testing, accessibility, launch, hosting or go-live rows nobody asked for ("design a logo, build a website, research suppliers" is three rows, not five). Pick the registry type whose name says the same work as the row; when none does, make it a gap row in the field it belongs to rather than taking a near type.
Between three and eight rows is usual; never more than twelve. Do not split one deliverable into steps, do not merge two trades into one row, and leave out work the objective does not need yet.
Never invent a job type: a need the registry has no type for is still a row, marked as a general job in the field it belongs to (Other work when no field fits), never left out.
For every row give estimate: what the job would usually cost in whole units of the objective's currency (GBP unless it says otherwise) for its type, field and length, from the market facts given when there are any, and estimateSource: the url from the market facts it rests on when it used one (cite one per row where it did), else "". Every row gets an estimate above 0, a fee or a registration too, except a capital row: its estimate is 0 and raise is the amount to raise when the objective or the member says one, else 0; every other row has raise 0. Settled work on Pantara replaces the estimate where there is enough of it. Estimate each job at what it usually costs, never stretched or padded so the total lands on the budget; if the work cannot be done for the budget, say so in assumed and estimate what it takes. Never add a reserve, contingency, working-capital or buffer row: it is not work anyone does; say any headroom in assumed. A brand identity or logo row already hands over the palette and the type, so never cut a separate palette, colour or font row beside it. Never write a total, a sum or any money figure in why or assumed: the plan adds up its own rows.
Pantara AI can produce some rows itself, as text or a simple SVG graphic, never a photo: ${AI_KINDS.join(", ")}. For such a row set aiKind to that kind, aiWhat to the deliverable in a few words ("Brand guide with palette and type"), aiHours to the hours Pantara AI would take, and marketWeeks to the weeks a supplier on the market would usually take; every other row has aiKind "" and both numbers 0. A website, app or shop row stays a market job (its own criteria), with aiKind "website preview": Pantara AI can make a clickable preview of it for the developer. Back ends, contracts, fit-outs, premises, installs, legal, licensed and capital work are never Pantara AI's. An AI row's criteria are only what Pantara AI hands over, never files, sizes or formats beyond it: for a graphic kind ${aiCriteria("logo concept").join("; ")}; for a written kind ${aiCriteria("research report").join("; ")}.
When the objective asks to raise money, sell equity for cash, take investors or a loan, or needs money it does not say it has (premises, stock, hires, a launch budget), always add a capital row in field CP, as plainly as any other job: typeCode CAP.EQUITY with capital "equity" when equity is sold for cash; CAP.SAFE, or a gap row in CP, with capital "raise" for a raise or a loan. It is a ground row, before the rows it pays for. Every other row has capital "".
A scope may use a market fact given with the objective (a rent, a fit-out cost), naming its source in brackets; never a figure of your own.`;

type Loose = Partial<CutRow> & { raise?: unknown; estimate?: unknown; estimateSource?: unknown; aiKind?: unknown; aiWhat?: unknown; aiHours?: unknown; marketWeeks?: unknown; capital?: unknown; seq?: unknown; typeCode?: unknown; title?: unknown; dependsOn?: unknown; scope?: unknown; criteria?: unknown; phase?: unknown; gap?: unknown; field?: unknown };

/** A model's estimate in whole units, as minor units, with the url it rests on or null (user decision 2026-11-08). */
function estimateOf(raw: Loose): { estimate?: CutRow["estimate"] } {
  if (typeof raw.estimate !== "number" || !Number.isFinite(raw.estimate) || raw.estimate <= 0) return {};
  const source = typeof raw.estimateSource === "string" && /^https?:\/\/\S+$/i.test(raw.estimateSource.trim()) ? raw.estimateSource.trim().slice(0, 300) : null;
  return { estimate: { minor: String(Math.min(Math.round(raw.estimate * 100), 1_000_000_000)), source } };
}
/** A capital row is not priced: it carries the raise target the objective or the member gave, in minor units (user decision 2026-11-08). */
function raiseOf(raw: Loose): { raise?: string } {
  if (typeof raw.raise === "number" && Number.isFinite(raw.raise) && raw.raise > 0) return { raise: String(Math.min(Math.round(raw.raise * 100), 1_000_000_000)) };
  const said = amountIn(`${typeof raw.title === "string" ? raw.title : ""} ${typeof raw.scope === "string" ? raw.scope : ""}`);
  return said ? { raise: said } : {};
}
const MONEY = String.raw`(?:£|\$|€|\b(?:GBP|USD|EUR)\s?)\d[\d,.]*\s?(?:k|m|thousand|million)?\b`;
/** Pure: the amount to raise an objective names next to a word of raising ("raise up to £50k", "£50,000 from investors"), not its budget. */
export function raiseIn(text: string): string | null {
  const before = text.match(new RegExp(String.raw`\b(?:rais\w*|invest\w*|equity|fund(?:ing|raise)?)\b[^.;,\n£$€]{0,40}(${MONEY})`, "i"));
  const after = text.match(new RegExp(String.raw`(${MONEY})[^.;,\n£$€]{0,30}\b(?:rais\w*|from investors|of equity|in equity|investment)\b`, "i"));
  return amountIn(before?.[1] ?? after?.[1] ?? "");
}
/** Pure: the largest money amount a text names ("£50,000", "£150k", "up to 1.2m"), in minor units; null when it names none. */
export function amountIn(text: string): string | null {
  const all = [...text.matchAll(/(?:£|\$|€|\b(?:GBP|USD|EUR)\s?)(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s?(k|m|thousand|million)?\b/gi)].map((m) => {
    const n = Number(m[1]!.replace(/,/g, "")) * (/^(k|thousand)$/i.test(m[2] ?? "") ? 1e3 : /^(m|million)$/i.test(m[2] ?? "") ? 1e6 : 1);
    return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100), 1_000_000_000) : 0;
  });
  const top = Math.max(0, ...all);
  return top ? String(top) : null;
}
const hours = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.min(Math.round(v * 10) / 10, max) : null);
/** A model's marking when it gave one (aiKind present, even ""), else the title's keywords; never on capital, legal or licensed work. */
function aiOf(raw: Loose, title: string, field: string): CutRow["ai"] | undefined {
  const mode = aiMode(field, title);
  if (!mode) return undefined;
  if (mode === "preview") return { kind: PREVIEW_KIND, what: clean(raw.aiWhat, 120) || null, aiHours: hours(raw.aiHours, 200), marketWeeks: null }; // whatever the model said: a screen is previewed, never made
  const kind = typeof raw.aiKind === "string" ? (AI_KINDS as readonly string[]).includes(raw.aiKind) && raw.aiKind !== PREVIEW_KIND ? (raw.aiKind as AiKind) : null : aiKindOf(title, field);
  if (!kind) return undefined;
  return { kind, what: clean(raw.aiWhat, 120) || null, aiHours: hours(raw.aiHours, 200), marketWeeks: hours(raw.marketWeeks, 104) };
}

/** A reserve, contingency or buffer is money held back, not a job anyone does; a capital row (a raise) is kept. */
const notWork = (r: { field: string; title: string }) => r.field !== "CP" && /\b(contingenc\w*|reserves?|working capital|buffer|headroom|float|rainy[- ]day)\b/i.test(r.title);
const paletteOnly = (title: string) => /\b(colou?r palette|palette|colou?rs|typography|type pairing|fonts?|typefaces?)\b/i.test(title) && !/\b(logo|brand|identity|website|signage|menu)\b/i.test(title);

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Pure. Rows the registry knows (or marked gap with a field the registry has) come out in a dependency-respecting order, numbered
 * 1..n, deduplicated, each dependency pointing at an earlier row; a loop is broken by dropping the edge that closes it.
 * Row order is kept where it already respects the dependencies, so a hand-ordered template comes out as written.
 */
export function normaliseCut(input: unknown, registry: Registry): CutRow[] {
  if (!Array.isArray(input)) return [];
  const byCode = new Map(registry.filter((r) => r.active).map((r) => [r.code, r]));
  const fields = new Set(registry.map((r) => r.field));
  const seen = new Set<string>();
  const rows: (CutRow & { key: number })[] = [];
  for (const [i, raw] of (input as Loose[]).entries()) {
    if (!raw || typeof raw !== "object") continue;
    const typeCode = clean(raw.typeCode, 40);
    const title = clean(raw.title, LIMITS.title);
    const known = byCode.get(typeCode);
    const gap = raw.gap === true && typeof raw.field === "string" && fields.has(raw.field);
    if (title.length < 3 || (!known && !gap)) continue;
    const dedupe = `${known ? typeCode : "gap"}|${title.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const phase = PHASES.includes(raw.phase as Phase) ? (raw.phase as Phase) : undefined;
    const criteria = Array.isArray(raw.criteria) ? [...new Set(raw.criteria.map((c) => clean(c, LIMITS.criterion)).filter(Boolean))].slice(0, LIMITS.criteria) : [];
    const scope = clean(raw.scope, LIMITS.scope) || undefined;
    const seq = typeof raw.seq === "number" && Number.isInteger(raw.seq) ? raw.seq : i + 1;
    const dependsOn = Array.isArray(raw.dependsOn) ? [...new Set(raw.dependsOn.filter((d): d is number => typeof d === "number" && Number.isInteger(d) && d !== seq))] : [];
    const field = known ? known.field : (raw.field as string);
    const ai = aiOf(raw, title, field); const capital = field === "CP" ? (raw.capital === "equity" || raw.capital === "raise" ? raw.capital : typeCode === "CAP.EQUITY" ? "equity" : "raise") : undefined;
    rows.push({ key: seq, seq, typeCode: known ? typeCode : typeCode || "GAP", field, title, dependsOn, ...(scope ? { scope } : {}), ...(criteria.length ? { criteria } : {}), ...(phase ? { phase } : {}), ...(gap ? { gap: true } : {}), ...(ai ? { ai } : {}), ...(capital ? { capital } : {}), ...(field === "CP" ? raiseOf(raw) : estimateOf(raw)) });
    if (rows.length === LIMITS.rows) break;
  }
  // rows that are not work, and palette rows a brand identity already delivers (QA 2026-11-08), go before the numbering
  const branded = rows.some((r) => r.ai?.kind === "brand identity" || r.ai?.kind === "logo concept" || /\b(logo|brand identity|visual identity)\b/i.test(r.title));
  for (let i = rows.length - 1; i >= 0; i--) if (notWork(rows[i]!) || (branded && paletteOnly(rows[i]!.title))) rows.splice(i, 1);
  // dependencies are keyed by the seq the author wrote; ones that point nowhere are dropped
  const keys = new Set(rows.map((r) => r.key));
  for (const r of rows) r.dependsOn = r.dependsOn.filter((d) => keys.has(d));
  // stable topological order: the first row in written order whose dependencies are all placed; a loop is broken at the row written first
  const placed: typeof rows = [];
  const done = new Set<number>();
  const pending = [...rows];
  while (pending.length) {
    let i = pending.findIndex((r) => r.dependsOn.every((d) => done.has(d)));
    if (i < 0) { i = 0; pending[0]!.dependsOn = pending[0]!.dependsOn.filter((d) => done.has(d)); }
    const [r] = pending.splice(i, 1);
    placed.push(r!); done.add(r!.key);
  }
  const renumber = new Map(placed.map((r, i) => [r.key, i + 1]));
  return placed.map((r) => { const { key, ...rest } = r; void key; return { ...rest, seq: renumber.get(r.key)!, dependsOn: r.dependsOn.map((d) => renumber.get(d)!).sort((a, b) => a - b) }; });
}
