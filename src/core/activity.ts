// What members do, kept to explore the product (design/41, 0122). Core infrastructure writing in its own tx (GUIDELINES §2): a record of
// use, never a member's act. A Studio turn is always kept (running the service; the conversation itself is kept anyway); a page visit or
// a tracked click carries the person and company only when the person allowed analytics, else only the plan. Nothing typed is copied in.
import { sql } from "kysely";
import { db, tx } from "./db/client";
import { uuidv7 } from "./ids";
import { log } from "./log";

/** A path as a route: ids, codes and handles replaced, the query dropped, so visits group by screen and carry nobody's id. */
export function routeName(path: string): string {
  const p = (path.split(/[?#]/)[0] ?? "/").slice(0, 200) || "/";
  return p.split("/").map((seg, i, all) => {
    if (!seg) return seg;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) return ":id";
    if (/^[A-Z]{1,2}-[A-Z0-9]{2,}[A-Z0-9-]*$/.test(seg)) return ":code"; // J-SC4K2P9, P-RJ1, PT-…
    if (/^\d+$/.test(seg)) return ":n";
    const parent = all[i - 1];
    if (parent && ["record", "r", "c", "p", "f", "invite", "verify", "reset", "undo-email", "template"].includes(parent)) return ":handle";
    return seg.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 40) || ":x";
  }).join("/");
}

/** Allowed click names: a fixed list, so a beacon cannot write anything it likes. */
// a card's yes or no is kept with the proposal, a chip is sent as the member's message: neither needs a click of its own
export const CLICKS = ["studio.retry", "studio.stop", "studio.model", "studio.preview_open", "studio.download", "studio.copy"] as const;
export type ClickName = typeof CLICKS[number];

export type TurnRecord = {
  personId: string; companyId: string | null; threadId: string; surface: string;
  data: { model: string | null; by: string; outcome: string; ms: number; credits: number; tools: string[]; failed: string[]; refused: string[];
    parts: Record<string, number>; words: number; files: number; stopped: boolean; workspace: number; preview: boolean };
};

async function planOf(companyId: string | null): Promise<string | null> {
  return companyId ? (await db().selectFrom("companies").select("plan").where("id", "=", companyId).executeTakeFirst())?.plan ?? null : null;
}

/** One Studio turn: what ran, what failed, how long, what it cost. Never fails the turn. */
export async function recordTurn(t: TurnRecord) {
  try {
    const plan = await planOf(t.companyId);
    await tx((q) => q.insertInto("activity").values({ id: uuidv7(), kind: "turn", person_id: t.personId, company_id: t.companyId, plan, name: t.surface, thread_id: t.threadId, data: JSON.stringify(t.data) }).execute());
    log.info({ person: t.personId, company: t.companyId, thread: t.threadId, plan, surface: t.surface, ...t.data, tools: t.data.tools.join(","), failed: t.data.failed.join(","), refused: t.data.refused.length, parts: undefined }, "studio turn");
  } catch (e) { log.warn({ err: String(e) }, "turn not recorded"); }
}

/** A page visit or a tracked click. The person and company are kept only with their analytics consent. */
export async function recordVisit(who: { personId: string; companyId: string | null } | null, kind: "page" | "click", name: string, data: Record<string, unknown> = {}) {
  try {
    const consent = who ? (await db().selectFrom("consents").select("allowed").where("person_id", "=", who.personId).where("key", "=", "analytics").executeTakeFirst())?.allowed === true : false;
    const plan = who ? await planOf(who.companyId) : null;
    await tx((q) => q.insertInto("activity").values({ id: uuidv7(), kind, name: name.slice(0, 200), plan, person_id: consent ? who!.personId : null, company_id: consent ? who!.companyId : null, data: JSON.stringify(data) }).execute());
  } catch (e) { log.warn({ err: String(e) }, "visit not recorded"); }
}

/** Activity older than 180 days goes (design/41). */
export async function pruneActivity(days = 180): Promise<number> {
  const r = await tx((q) => q.deleteFrom("activity").where("at", "<", sql<Date>`now() - make_interval(days => ${days})`).executeTakeFirst());
  return Number(r.numDeletedRows);
}
