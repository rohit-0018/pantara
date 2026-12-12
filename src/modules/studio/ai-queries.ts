// Pantara AI work, read for the company that asked for it only (client call 2026-11-07, P12).
import { shareUrl } from "./share-link";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { creditPrice, priceFor } from "@/core/ports/engine";
import { WorkMeta } from "@/core/engine/work";
import { sanitiseHtml } from "@/core/engine/html";
import { roomForWords, sanitiseSvg, svgDataUrl } from "@/core/engine/svg";
import type { SiteLogo } from "@/core/engine/site-runtime";
import { barLogo, onPage } from "./svg-edit";
import { withKit } from "@/core/engine/site-craft";
import { photoFallbacks } from "@/core/engine/site-photos";
import { workHref, projectWorkHref, aiRowOf, formOf, AI_WORK_KIND, CHANGE_KIND, EDIT_KIND } from "./ai-work";
import { officeOf, fileStem } from "./ai-download";
import { readStored } from "@/core/files";

export type AiWorkState = "running" | "done" | "failed";

/** One piece of work; another company's id, and a quote not yet confirmed, read as none. */
export async function aiWorkById(id: string, companyId: string) {
  const w = await db().selectFrom("studio_ai_works as w").innerJoin("studio_plans as p", "p.id", "w.plan_id").leftJoin("projects as j", (q) => q.onRef("j.id", "=", "p.project_id").on("j.company_id", "=", companyId))
    .select(["w.id", "w.plan_id", "w.seq", "w.kind", "w.title", "w.body", "w.svg", "w.meta", "w.state", "w.credits", "w.error", "w.created_at", "w.finished_at", "w.root_id", "w.version", "w.ask", "w.note", "w.learned", "w.html", "w.office", "w.share_id", "w.picture_id", "p.objective", "j.code as projectCode",
      sql<boolean>`not exists (select 1 from studio_ai_works n where n.plan_id = w.plan_id and n.seq = w.seq and n.company_id = w.company_id and n.state in ('running', 'done') and n.created_at > w.created_at)`.as("latest")])
    .where("w.id", "=", id).where("w.company_id", "=", companyId).where("p.company_id", "=", companyId).where("w.state", "<>", "quoted").executeTakeFirst();
  if (!w) return null;
  const m = WorkMeta.safeParse(w.meta);
  // a finished piece in a project opens there with it open, the business's one home (client 2026-12-04: "so many pages")
  return { ...w, meta: m.success ? m.data : null, state: w.state as AiWorkState, href: w.projectCode && w.state === "done" && w.latest ? projectWorkHref(w.projectCode, w.id) : workHref(w.plan_id, w.id) };
}

const MAX_CONCEPTS = 5; // the logo maker draws at most four more than the first (work.ts moreDirections)
export type WorkLive = { id: string; /** the piece its versions share */ root: string; /** its plan row, to make it again */ planId: string; seq: number; /** the change it was asked for, when one */ ask: string | null; title: string; state: AiWorkState; form: "text" | "visual" | "site" | "picture"; href: string; /** the project it sits in */ project: string | null; preview: string | null; download: string;
  excerpt: string | null; /** the business's earlier changes this piece was made with (0135), full reads only */ learned?: string[]; svg: string | null; /** the other logo directions drawn with the main one, sanitised, up to 5 */ concepts: string[]; error: string | null; startedAt: string; /** how long done work of this form took here lately, in seconds */ typical: number | null;
  /** every finished version of the piece, oldest first, read for the panel only */ versions: { id: string; version: number }[];
  /** the file kind a text piece also downloads as */ file: "docx" | "xlsx" | "pptx" | null;
  /** what is written so far while it runs, for the panel only: the page made safe, or the text */ draft: string | null };
/** The page or text in a piece's words so far; a drawing shows only once whole. */
export function draftOf(sofar: string | null, form: WorkLive["form"]): string | null {
  if (!sofar || form === "visual" || form === "picture") return null;
  if (form === "text") return sofar.replace(/```[\s\S]*$/, "").trim() || null;
  const at = sofar.search(/```html/i);
  return at < 0 ? null : withKit(sanitiseHtml(photoFallbacks(sofar.slice(at)).replace(/^```html\s*/i, "").replace(/```[\s\S]*$/, "").replace(/<img\b[^>]*\{\{logo\}\}[^>]*>?/gi, "")), { still: true }); // the logo is filled in once the page is whole (live check 2026-11-26)
}
/** One piece as the conversation follows it: its state while running, and what it made once done (client call 2026-11-24, 52:00, 01:40:28). */
export async function workLive(id: string, companyId: string, full = false): Promise<WorkLive | null> {
  const w = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? await aiWorkById(id, companyId) : null;
  if (!w) return null;
  const form = w.picture_id || w.kind === "photo" ? "picture" : w.html || w.kind === "site" ? "site" : w.svg || w.kind === "visual" ? "visual" : "text";
  const t = w.state !== "running" ? null : await db().selectFrom("studio_ai_works").select(sql<number | null>`percentile_cont(0.5) within group (order by extract(epoch from finished_at - created_at))`.as("s"))
    .where("company_id", "=", companyId).where("state", "=", "done").where("kind", "=", w.kind).where("created_at", ">", sql<Date>`now() - interval '60 days'`).executeTakeFirst();
  const base = `/studio/${w.plan_id}/ai/${w.id}`;
  const versions = !full ? [] : (await versionsOf(w.root_id ?? w.id, companyId)).filter((v) => v.state === "done" || v.id === w.id).map((v) => ({ id: v.id, version: v.version }));
  return { id: w.id, root: w.root_id ?? w.id, planId: w.plan_id, seq: w.seq, ask: w.ask, title: w.title, state: w.state, form, href: w.href, project: w.projectCode ?? null, preview: w.html ? `${base}/preview` : w.picture_id && w.state === "done" ? `/f/${w.picture_id}` : null, download: `${base}/download`,
    excerpt: w.state === "done" && w.body ? w.body.slice(0, full ? 200_000 : 1200) : null, learned: full && w.state === "done" ? w.learned ?? [] : [], svg: w.state === "done" && w.svg ? roomForWords(w.svg) : null, concepts: w.state === "done" && w.svg ? (w.meta?.concepts ?? []).map((c) => sanitiseSvg(c)).filter((c): c is string => !!c).map(roomForWords).slice(0, MAX_CONCEPTS) : [], error: w.state === "failed" ? (w.error ?? "It did not finish.").slice(0, 300) : null,
    startedAt: new Date(w.created_at).toISOString(), typical: t?.s ? Math.round(Number(t.s)) : null, versions,
    draft: full && w.state === "running" ? draftOf(w.body, form) : null, file: officeOf(w.office)?.kind ?? null };
}

const PICTURE_EXT: Record<string, string> = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" };
/** A picture piece's bytes as a file to keep, for the company that asked for it only (Studio as Claude, 2026-11-26). */
export async function pictureFile(id: string, companyId: string): Promise<{ name: string; type: string; body: Buffer } | null> {
  const w = await aiWorkById(id, companyId);
  if (!w?.picture_id || w.state !== "done") return null;
  const f = await db().selectFrom("files").select(["storage_key", "sealed", "mime"]).where("id", "=", w.picture_id).where("owner_company_id", "=", companyId).executeTakeFirst();
  return f ? { name: `${fileStem(w.title)}-v${w.version}${PICTURE_EXT[f.mime] ?? ""}`, type: f.mime, body: await readStored(f) } : null;
}

/** Pantara AI's results across some plans of the company, the newest version of each row's piece (a change that failed leaves the one
 *  before it), for the Studio to find one the member names ("the biography text") and change it (client call 2026-11-24, 01:43:19). */
export async function resultsOf(planIds: string[], companyId: string) {
  if (!planIds.length) return [];
  const rows = await db().selectFrom("studio_ai_works as w").innerJoin("companies as c", "c.id", "w.company_id")
    .select(["w.id", "w.plan_id", "w.seq", "w.kind", "w.title", "w.state", "w.version", "w.from_id", "w.finished_at", "w.share_id", "c.handle"])
    .where("w.plan_id", "in", planIds).where("w.company_id", "=", companyId).where("w.state", "in", ["running", "done", "failed"]).orderBy("w.created_at", "desc").limit(300).execute();
  const seen = new Set<string>();
  const madeOnce = new Set(rows.filter((r) => r.state === "done").map((r) => `${r.plan_id}:${r.seq}`)); // a failed run again never hides a made piece (user 2026-11-26)
  return rows.filter((r) => { const k = `${r.plan_id}:${r.seq}`; if (seen.has(k) || (r.state === "failed" && (r.from_id || madeOnce.has(k)))) return false; seen.add(k); return true; })
    // its public link when shared, whole, so the model gives the real address (prod 2026-12-01)
    .map((r) => ({ workId: r.id, planId: r.plan_id, seq: r.seq, kind: r.kind, title: r.title, state: r.state as AiWorkState, version: r.version, href: workHref(r.plan_id, r.id), publicLink: r.share_id ? shareUrl(r.handle, r.share_id) : null }));
}

/** Every version of a piece, first to last (client feedback 2026-11-08). */
export async function versionsOf(rootId: string, companyId: string) {
  const rows = await db().selectFrom("studio_ai_works").select(["id", "plan_id", "version", "state", "credits", "note", "ask", "created_at"])
    .where((eb) => eb.or([eb("id", "=", rootId), eb("root_id", "=", rootId)])).where("company_id", "=", companyId).where("state", "<>", "quoted").orderBy("version").orderBy("created_at").limit(100).execute();
  return rows.map((r) => ({ ...r, href: workHref(r.plan_id, r.id) }));
}

/** The newest work per row of a plan, by seq, for the board's cards (PlanCard.ai.work). A change that failed leaves the version before it showing.
 *  Only work of the row's own form counts: a row now previewed beside a market build shows its preview, not an older piece of another kind
 *  (QA 2026-11-08), which stays at its own address. */
export async function aiWorksOf(planId: string, companyId: string): Promise<Map<number, { id: string; state: AiWorkState; href: string }>> {
  const [plan, rows] = await Promise.all([
    db().selectFrom("studio_plans").select("rows").where("id", "=", planId).where("company_id", "=", companyId).executeTakeFirst(),
    db().selectFrom("studio_ai_works").select(["id", "seq", "kind", "state", "from_id", "created_at"]).where("plan_id", "=", planId).where("company_id", "=", companyId)
      .where("state", "<>", "quoted").orderBy("created_at", "desc").limit(200).execute(),
  ]);
  // a row's own form: a preview beside a market build, or a website Pantara AI makes itself, are both pages (user 2026-11-26)
  const site = (seq: number) => { const row = aiRowOf(plan?.rows, seq); return !!row && formOf(row) === "site"; };
  const out = new Map<number, { id: string; state: AiWorkState; href: string }>();
  for (const r of rows) {
    if ((r.state === "failed" && r.from_id) || (r.kind === "site") !== site(r.seq)) continue;
    const had = out.get(r.seq);
    if (had && !(had.state === "failed" && r.state === "done")) continue; // a failed run again never hides the piece already made
    out.set(r.seq, { id: r.id, state: r.state as AiWorkState, href: workHref(planId, r.id) });
  }
  return out;
}

/** What one piece of Pantara AI work costs now; operators tune it in credit_prices. */
/** Each row's latest quote, in credits: the board says the same figure the card does ("up to" the plan price only before a quote;
 *  live Studio test 2026-11-30: the card said 10 credits, the board "up to 25"; a running or made piece keeps its price, QA 2026-12-03). */
export async function aiQuotesOf(planId: string, companyId: string): Promise<Record<number, number>> {
  const rows = await db().selectFrom("studio_ai_works").select(["seq", "credits"]).where("plan_id", "=", planId).where("company_id", "=", companyId)
    .where("state", "in", ["quoted", "running", "done"]).orderBy("created_at", "desc").limit(200).execute();
  const out: Record<number, number> = {};
  for (const r of rows) if (!(r.seq in out)) out[r.seq] = r.credits;
  return out;
}
export const aiWorkPrice = (companyId: string) => priceFor(db(), companyId, AI_WORK_KIND);

/** The three change prices, for the page to say before anything is asked. */
export async function changePrices(companyId?: string) {
  const at = (k: string) => (companyId ? priceFor(db(), companyId, k) : creditPrice(db(), k));
  const [small, big, remake, edit] = await Promise.all([at(CHANGE_KIND.small), at(CHANGE_KIND.big), at(CHANGE_KIND.remake), at(EDIT_KIND)]);
  return { small, big, remake, edit };
}

/** The person's own conversation that holds a plan, newest first, for the way back to it; threads are per person per company (design/09). */
export async function threadOfPlan(planId: string, companyId: string, personId: string) {
  return (await db().selectFrom("assistant_threads").select(["id", "title"]).where("company_id", "=", companyId).where("person_id", "=", personId)
    .where(sql<boolean>`${planId}::uuid = any(plan_ids)`).orderBy("created_at", "desc").limit(1).executeTakeFirst()) ?? null;
}

/** A piece its company shared (studio.shareWork), as anyone with the link reads it: only a finished piece whose share id and company
 *  handle both match, while it is shared; nothing about the plan (its ids find a site's logo), the credits or who asked for it. */
export async function sharedWork(handle: string, shareId: string) {
  if (!/^[A-Za-z0-9]{12}$/.test(shareId) || !/^[a-z0-9-]{1,60}$/.test(handle)) return null;
  const w = await db().selectFrom("studio_ai_works as w").innerJoin("companies as c", "c.id", "w.company_id")
    .select(["w.id", "w.plan_id", "w.company_id", "w.kind", "w.title", "w.body", "w.svg", "w.meta", "w.html", "w.shared_at", "w.finished_at", "c.name as company", "c.handle", "c.state as company_state"])
    .where("w.share_id", "=", shareId).where("c.handle", "=", handle).where("w.shared_at", "is not", null).where("w.state", "=", "done").executeTakeFirst();
  if (!w || w.company_state !== "active") return null; // a suspended or closed company's shares stop opening
  const m = WorkMeta.safeParse(w.meta);
  return { ...w, meta: m.success ? m.data : null };
}


/** The plans that belong together with this one: its own conversation's and its project's. A company with several brands never lends one
 *  brand's logo or copy to another's piece (live check 2026-11-26: a tea site came out under a coffee brand's name). */
export async function kinPlans(planId: string, companyId: string): Promise<string[]> {
  const [threads, plan] = await Promise.all([
    db().selectFrom("assistant_threads").select("plan_ids").where("company_id", "=", companyId).where(sql<boolean>`${planId}::uuid = any(plan_ids)`).execute(),
    db().selectFrom("studio_plans").select("project_id").where("id", "=", planId).where("company_id", "=", companyId).executeTakeFirst(),
  ]);
  const inProject = plan?.project_id ? await db().selectFrom("studio_plans").select("id").where("company_id", "=", companyId).where("project_id", "=", plan.project_id).execute() : [];
  return [...new Set([planId, ...threads.flatMap((t) => (t.plan_ids ?? []) as string[]), ...inProject.map((p) => p.id)])];
}

/** A conversation's logos, this piece's business first: its own plan's, then one its brief names, then one drawn before it; newest within (owner 2026-12-03: a sister's shop in the same chat took the website's logo). */
export async function ownBrandFirst<T extends { plan_id: string; meta: unknown }>(planId: string, companyId: string, rows: T[]): Promise<T[]> {
  const brief = (await db().selectFrom("studio_plans").select("objective").where("id", "=", planId).where("company_id", "=", companyId).executeTakeFirst())?.objective ?? "";
  const flat = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const named = (r: T) => { const m = WorkMeta.safeParse(r.meta); const n = m.success ? flat(m.data.name) : ""; return n.trim() !== "" && flat(brief).includes(n); };
  const rank = (r: T) => (r.plan_id === planId ? 3 : named(r) ? 2 : r.plan_id < planId ? 1 : 0); // plan ids are uuidv7: an earlier plan sorts lower
  return [...rows].sort((x, y) => rank(y) - rank(x));
}

/** The logo a website shows when it is served: its own business's drawing first (`ownBrandFirst`), else its kin's, of the site's own company only (owner 2026-12-03). */
// a light bar shows the logo in its own colours, not the dark bar's lifted one turned over (owner 2026-12-03: Petal Post's petal went black)
const lightOf = (svg: string) => { const own = onPage(svg, false); return own === onPage(svg) ? {} : { light: svgDataUrl(own) }; };
export async function siteLogo(planId: string, companyId: string): Promise<SiteLogo | null> {
  const kin = await kinPlans(planId, companyId);
  const rows = await db().selectFrom("studio_ai_works").select(["svg", "meta", "plan_id"]).where("company_id", "=", companyId).where("state", "=", "done").where("svg", "is not", null).where("meta", "is not", null)
    .where("plan_id", "in", kin).orderBy(sql`plan_id = ${planId}`, "desc").orderBy("created_at", "desc").limit(40).execute();
  const [v] = await ownBrandFirst(planId, companyId, rows);
  if (!v?.svg) return null;
  const svg = roomForWords(v.svg); // logos drawn before the frame fix get room for their words at serve (QA 2026-12-03)
  const bar = barLogo(svg);
  const m = WorkMeta.safeParse(v.meta);
  return { logo: svgDataUrl(onPage(svg)), mark: bar ? { src: svgDataUrl(onPage(bar.svg)), named: bar.named, ...lightOf(bar.svg) } : null, name: m.success ? m.data.name : null };
}
