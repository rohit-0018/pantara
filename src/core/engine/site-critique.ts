// A new website's self-check (ADR-027): screenshots of the page as served are critiqued against a rubric, and the fixes come back as
// exact {find, replace} edits applied in code; any edit that does not land exactly once leaves the page as it was.
import { anthropic, billedInput } from "./anthropic";
import { sanitiseHtml } from "./html";
import { withKit } from "./site-craft";
import { forModel } from "./site-photos";
import { servedSite, type SiteLogo } from "./site-runtime";
import { env } from "../env";
import { log } from "../log";
import type { ShotPort, Taken } from "../ports/shot";

export type Fix = { section: string; viewport: "desktop" | "phone" | "both"; check: number; severity: "high" | "med" | "low"; see: string; do: string };
export type Edit = { find: string; replace: string };
export type Usage = { inputTokens: number; outputTokens: number; model: string };
export type Checked = { outcome: "answered"; html: string; fixes: Fix[]; applied: number; facts: Taken["facts"]; usage: Usage; ms: { shots: number; critique: number; fix: number; recheck: number } } | { outcome: "error"; reason: string; usage?: Usage };

export const MAX_FIXES = 8;
const MAX_EDITS = 24;

/** Run in the page at each viewport: horizontal overflow, and rows of siblings whose heights differ (cards a row should share). */
export const MEASURE = `
const where = (e) => { const s = e.closest("section[id],header,footer,[id]"); return (s && s.id ? "#" + s.id : s ? s.tagName.toLowerCase() : "body") + " ." + String(e.className || e.tagName.toLowerCase()).trim().split(/\\s+/).slice(0, 2).join("."); };
const rows = [];
for (const box of document.querySelectorAll("body *")) {
  const kids = [...box.children].filter((k) => { const r = k.getBoundingClientRect(); return r.width > 40 && r.height > 40; });
  if (kids.length < 2) continue;
  const byTop = new Map();
  for (const k of kids) { const t = Math.round(k.getBoundingClientRect().top / 4); byTop.set(t, [...(byTop.get(t) || []), k]); }
  for (const row of byTop.values()) {
    if (row.length < 2 || row.some((k) => k.getBoundingClientRect().width > box.getBoundingClientRect().width * 0.6)) continue;
    const hs = row.map((k) => k.getBoundingClientRect().height);
    const spread = Math.round(Math.max(...hs) - Math.min(...hs));
    if (spread > 24) rows.push({ where: where(box), items: row.length, spreadPx: spread });
  }
}
return { overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth), unevenRows: rows.sort((a, b) => b.spreadPx - a.spreadPx).slice(0, 6) };`;

const RUBRIC = `Score only what is visible. Checks:
1 half-empty rows: a text block with dead space beside it (desktop);
2 content width or side gutter differs between sections;
3 a card row with uneven heights, or prices and buttons not on one line;
4 photo cards mixed (some with a photo, some without) or photos with mismatched aspect or crop;
5 spacing: dead bands, uneven gaps between sections, a panel taller than its content;
6 text on a photo or colour that is hard to read (name the element);
7 phone: horizontal overflow, grids not one column, a word broken in a narrow column, tap targets under 44 px, figures not stacked;
8 headings and eyebrows styled differently between sections, a k-rise or k-fill heading over two lines;
9 top bar or hero: words unreadable, logo clipped, the hero under one screen or over two;
10 footer missing its nav, contact or legal line.`;

const FIX_SCHEMA = { type: "object", additionalProperties: false, required: ["fixes"], properties: { fixes: { type: "array", items: { type: "object", additionalProperties: false, required: ["section", "viewport", "check", "severity", "see", "do"],
  properties: { section: { type: "string" }, viewport: { type: "string", enum: ["desktop", "phone", "both"] }, check: { type: "integer" }, severity: { type: "string", enum: ["high", "med", "low"] }, see: { type: "string" }, do: { type: "string" } } } } } };
const EDIT_SCHEMA = { type: "object", additionalProperties: false, required: ["edits"], properties: { edits: { type: "array", items: { type: "object", additionalProperties: false, required: ["find", "replace"], properties: { find: { type: "string" }, replace: { type: "string" } } } } } };

type Body = { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
const jsonOf = (b: Body): unknown => {
  const text = (b.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
  try { return JSON.parse(text); } catch { const m = /\{[\s\S]*\}/.exec(text); try { return m ? JSON.parse(m[0]) : null; } catch { return null; } }
};
const SEVERITY = { high: 0, med: 1, low: 2 } as const;

/** Pure: the model's fixes kept only when well formed, high first, at most MAX_FIXES. */
export function parseFixes(v: unknown): Fix[] {
  const list = (v as { fixes?: unknown })?.fixes;
  if (!Array.isArray(list)) return [];
  const ok = list.filter((f): f is Fix => !!f && typeof f === "object" && typeof f.section === "string" && typeof f.do === "string" && f.do.trim() !== ""
    && ["desktop", "phone", "both"].includes(f.viewport) && f.severity in SEVERITY && Number.isInteger(f.check) && typeof f.see === "string");
  return ok.map((f) => ({ ...f, section: f.section.slice(0, 120), see: f.see.slice(0, 400), do: f.do.slice(0, 400) })).sort((a, b) => SEVERITY[a.severity] - SEVERITY[b.severity]).slice(0, MAX_FIXES);
}

const tokens = (html: string) => (html.match(/\{\{[^}]*\}\}/g) ?? []).sort().join("\n");
const ids = (html: string) => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!));

/** Pure: every edit applied in turn, each `find` landing exactly once; null when one does not, or when an id or a {{…}} token is lost. */
export function applyEdits(html: string, edits: Edit[]): string | null {
  if (!edits.length || edits.length > MAX_EDITS) return null;
  let out = html;
  for (const e of edits) {
    if (typeof e?.find !== "string" || typeof e.replace !== "string" || !e.find || e.find === e.replace) return null;
    const at = out.indexOf(e.find);
    if (at < 0 || out.indexOf(e.find, at + 1) >= 0) return null;
    out = out.slice(0, at) + e.replace + out.slice(at + e.find.length);
  }
  const before = ids(html), after = ids(out);
  if (tokens(out) !== tokens(html) || [...before].some((i) => !after.has(i))) return null;
  return out;
}

async function ask(model: string, max_tokens: number, schema: object, system: string, content: unknown[], signal?: AbortSignal): Promise<{ json: unknown; usage: Usage } | null> {
  const res = await anthropic({ model, max_tokens, output_config: { effort: "low", format: { type: "json_schema", schema } }, system, messages: [{ role: "user", content }] }, signal, { background: true });
  if (!res.ok) { log.warn({ status: res.status, err: (await res.text().catch(() => "")).slice(0, 300), model }, "site self-check call refused"); return null; }
  const b = (await res.json()) as Body;
  return { json: jsonOf(b), usage: { inputTokens: billedInput(b.usage), outputTokens: b.usage?.output_tokens ?? 0, model } };
}

/** The finished, stored page (kit and photos in) checked once on screen; the page back unchanged when there is nothing to fix or a fix does not apply. */
export async function selfCheck(stored: string, o: { port: ShotPort; logo: SiteLogo | null; business: string; signal?: AbortSignal }): Promise<Checked> {
  const t0 = Date.now();
  const taken = await o.port.take(servedSite(stored, o.logo, { still: true }), { measure: MEASURE }).catch((e) => { log.warn({ err: String(e).slice(0, 300) }, "site screenshots failed"); return null; });
  if (!taken?.shots.length) return { outcome: "error", reason: "no screenshots" };
  const t1 = Date.now();
  const short = forModel(stored);
  const images = taken.shots.map((s) => ({ type: "image", source: { type: "base64", media_type: "image/png", data: s.png.toString("base64") } }));
  const said = taken.shots.map((s, i) => `image ${i + 1}: ${s.viewport} at ${Math.round(s.at * 100)}% down`).join("; ");
  const crit = await ask(env().ENGINE_MODEL_CHEAP, 2000, FIX_SCHEMA,
    `You are a senior art director checking a one-page website for ${o.business.slice(0, 120)} before the client sees it. ${RUBRIC}\nThe measured facts are exact; trust them over your eye. Report at most ${MAX_FIXES} fixes, high severity first, each naming the section by its id or class from the HTML, what you see, and what to change in its CSS or markup. Report nothing that is fine; an empty list when the page is ready.`,
    [...images, { type: "text", text: `${said}\nMeasured facts: ${JSON.stringify(taken.facts)}\nThe page's HTML (pictures as {{kept:n}}):\n${short.html}` }], o.signal);
  const t2 = Date.now();
  if (!crit) return { outcome: "error", reason: "critique failed" };
  const fixes = parseFixes(crit.json);
  const usage: Usage = { ...crit.usage };
  const done = (html: string, applied: number, t3: number, t4 = t3): Checked => ({ outcome: "answered", html, fixes, applied, facts: taken.facts, usage, ms: { shots: t1 - t0, critique: t2 - t1, fix: t3 - t2, recheck: t4 - t3 } });
  if (!fixes.length) return done(stored, 0, t2);
  const model = env().ENGINE_MODEL_SITE ?? env().ENGINE_MODEL;
  const fix = await ask(model, 8000, EDIT_SCHEMA,
    `Apply only the listed fixes to this web page, as edits. Each edit's find is a short exact snippet copied from the page that occurs exactly once (add surrounding text until it is unique); replace is its new text. Prefer changes in the <style>. Keep every word, price, brand name, id, {{…}} token and class the page uses; add no photograph slots and no scripts. At most ${MAX_EDITS} edits.`,
    [{ type: "text", text: `Fixes:\n${JSON.stringify(fixes)}\n\nThe page:\n${short.html}` }], o.signal);
  const t3 = Date.now();
  if (fix) { usage.inputTokens += fix.usage.inputTokens; usage.outputTokens += fix.usage.outputTokens; }
  const edits = ((fix?.json as { edits?: Edit[] } | null)?.edits ?? []);
  const edited = applyEdits(short.html, Array.isArray(edits) ? edits : []);
  const safe = edited ? sanitiseHtml(short.restore(edited)) : null;
  if (!safe) { log.info({ fixes: fixes.length, edits: Array.isArray(edits) ? edits.length : 0 }, "site self-check edits did not apply: page kept as it was"); return done(stored, 0, t3); }
  const out = withKit(safe)!;
  // an edit that makes a viewport scroll sideways (a nowrap heading on a phone, live run 2026-12-03) loses to the page as it was
  const again = await o.port.take(servedSite(out, o.logo, { still: true }), { measure: MEASURE }).catch(() => null);
  if (!again || wider(again.facts, taken.facts)) { log.info({ fixes: fixes.length }, "site self-check edits not kept: overflow or no second look"); return done(stored, 0, t3, Date.now()); }
  return done(out, edits.length, t3, Date.now());
}

const overflow = (f: unknown) => Number((f as { overflowPx?: unknown } | undefined)?.overflowPx) || 0;
const wider = (now: Taken["facts"], was: Taken["facts"]) => (["desktop", "phone"] as const).some((v) => overflow(now[v]) > overflow(was[v]));
