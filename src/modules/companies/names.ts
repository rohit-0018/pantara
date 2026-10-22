// Names and handles a member may take: never one that reads as Pantara itself, never a look-alike of another company's (25 I-1, I-11).
import { sql } from "kysely";
import type { Tx, Db } from "@/core/db/client";

/** A read: a transaction, or the database outside one (the live handle check). */
type Reads = Tx | Db;
import { namesPantara, skeleton } from "@/core/text";

/** Addresses Pantara's own pages use, and words that would read as Pantara speaking. */
export const RESERVED = new Set(["admin", "ops", "api", "pantara", "support", "help", "security", "market", "jobs", "work", "record", "settings", "join", "enter", "verify", "forgot", "reset", "welcome", "directory", "money", "inbox", "wire", "network", "societies", "race", "premium", "assistant", "prices", "search", "studio", "projects", "with", "c", "f", "invite", "promises", "seo"]);
// a handle with one of these as a hyphenated part ("pantara-ops", "northwind-support") reads as staff; inside a word ("workshops") it does not
const STAFF_PARTS = new Set(["pantara", "support", "admin", "administrator", "help", "helpdesk", "ops", "security", "official", "staff", "moderator", "abuse", "billing", "noreply", "verify", "verified"]);

/** A handle's look: hyphens off, rn→m, vv→w, 0→o, 1 and i→l. `harbor-mlnt`, `harbormint` and `harbor-mint` share one. The same steps
 *  run in SQL below, so the two must change together. */
export const handleSkeleton = (h: string) => h.replace(/-/g, "").replace(/rn/g, "m").replace(/vv/g, "w").replace(/[01i]/g, (c) => (c === "0" ? "o" : "l"));
const handleSkeletonSql = (col: string) => sql<string>`translate(replace(replace(replace(${sql.ref(col)}, '-', ''), 'rn', 'm'), 'vv', 'w'), '01i', 'oll')`;

export function handleReserved(h: string): boolean {
  if (RESERVED.has(h)) return true;
  const flat = handleSkeleton(h);
  if (flat.includes("pantara") || /^(support|admln|securlty|offlclal|helpdesk)/.test(flat)) return true;
  return h.split("-").some((p) => STAFF_PARTS.has(p));
}

/** Why this handle cannot be taken, or null: reserved, or one character's look away from another company's (live or redirecting). An
 *  exact match is left to the caller's own "taken" check. */
export async function handleProblem(tx: Reads, handle: string, selfCompanyId: string | null, selfPersonId: string | null = null): Promise<string | null> {
  if (handleReserved(handle)) return "That handle is reserved: it would read as Pantara's own. Try another.";
  const skel = handleSkeleton(handle);
  const live = await tx.selectFrom("companies").select("handle").where(handleSkeletonSql("handle"), "=", skel).where("handle", "<>", handle)
    .$if(!!selfCompanyId, (q) => q.where("id", "<>", selfCompanyId!)).limit(1).executeTakeFirst();
  const old = live ? null : await tx.selectFrom("handle_history").select("old_handle as handle").where(handleSkeletonSql("old_handle"), "=", skel).where("old_handle", "<>", handle)
    .$if(!!selfCompanyId, (q) => q.where("company_id", "<>", selfCompanyId!)).limit(1).executeTakeFirst();
  const person = live || old ? null : await tx.selectFrom("persons").select("handle").where(handleSkeletonSql("handle"), "=", skel).where("handle", "<>", handle)
    .$if(!!selfPersonId, (q) => q.where("id", "<>", selfPersonId!)).limit(1).executeTakeFirst();
  const near = live ?? old ?? person;
  return near ? `That handle is too close to @${near.handle}, another address, and could be mistaken for it. Try one of your own.` : null;
}

export const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;
export const HANDLE_TAKEN = "That handle is taken. Try another.";

/** Why this company or person (selfCompanyId / selfPersonId null) cannot take this handle, or null: its shape, reserved, taken (live, kept for
 *  another company's redirect, held back, or person's handle), or a look-alike. The one verdict for joining, changing a handle and the live check as
 *  somebody types (client call 2026-10-19, item 23), so the three can never disagree. */
export async function handleVerdict(tx: Reads, handle: string, selfCompanyId: string | null = null, selfPersonId: string | null = null): Promise<string | null> {
  if (!HANDLE_RE.test(handle)) return "A handle is 3–30 lowercase letters, digits or hyphens, starting and ending with a letter or digit.";
  if (handleReserved(handle)) return "That handle is reserved: it would read as Pantara's own. Try another.";
  const live = await tx.selectFrom("companies").select("id").where("handle", "=", handle).executeTakeFirst();
  if (live && live.id !== selfCompanyId) return HANDLE_TAKEN;
  const history = await tx.selectFrom("handle_history").select("company_id").where("old_handle", "=", handle).executeTakeFirst();
  if (history && history.company_id !== selfCompanyId) return HANDLE_TAKEN; // still redirects to the company that left it
  if (await tx.selectFrom("reserved_handles").select("handle").where("handle", "=", handle).executeTakeFirst()) return HANDLE_TAKEN;
  const person = await tx.selectFrom("persons").select("id").where("handle", "=", handle).executeTakeFirst();
  if (person && person.id !== selfPersonId) return HANDLE_TAKEN;
  return handleProblem(tx, handle, selfCompanyId, selfPersonId);
}

/** Up to three free handles near a taken one: the name with a number, then with "hq" and "co". Each is put to the same verdict. */
export async function handleSuggestions(tx: Reads, handle: string, selfCompanyId: string | null = null, selfPersonId: string | null = null): Promise<string[]> {
  const base = handle.replace(/-\d+$/, "").slice(0, 25).replace(/-+$/, "") || "my-company";
  const out: string[] = [];
  for (const c of [`${base}-2`, `${base}-hq`, `${base}-co`, `${base}-3`, `${base}-team`, `${base}-4`]) {
    if (out.length >= 3) break;
    if (c !== handle && !(await handleVerdict(tx, c, selfCompanyId, selfPersonId))) out.push(c);
  }
  return out;
}

/** Why a person cannot use this name, or null. Only staff may sign as Pantara. */
export function personNameProblem(name: string | null | undefined, operator: boolean): string | null {
  if (!name || operator) return null;
  return namesPantara(name) ? "A name cannot include “Pantara”: people would take it for Pantara speaking. Use your own name." : null;
}

/** Why a company (or an individual's record) cannot take this name, or null: it reads as Pantara, or it reads the same as a company already
 *  here once case, spacing, accents, invisible characters and Greek/Cyrillic look-alikes are set aside ("Ηarbor Mint Labs" with a Greek Eta).
 *  `current`: the name it has now; keeping it is never refused, so a form that sends every field saves the others. */
export async function companyNameProblem(tx: Tx, name: string, opts: { operator: boolean; selfCompanyId: string | null; current?: string | null }): Promise<string | null> {
  const skel = skeleton(name);
  if (!skel) return "A name needs at least one letter or digit.";
  if (opts.current && skeleton(opts.current) === skel) return null;
  if (!opts.operator && namesPantara(name)) return "A company name cannot include “Pantara”: people would take it for Pantara speaking. Use your company's own name.";
  // individuals may share a person's name with each other; nobody may share a company's. Read in full: names are short and companies few
  // next to the cost of a missed impersonation (a skeleton column and index is the step up when the table grows)
  const rows = await tx.selectFrom("companies").select("name").where("kind", "=", "company").$if(!!opts.selfCompanyId, (q) => q.where("id", "<>", opts.selfCompanyId!)).execute();
  const twin = rows.find((r) => skeleton(r.name) === skel);
  return twin ? `That name reads the same as “${twin.name}”, a company already on Pantara. Use your own name, or add what sets you apart, like a place or a trade.` : null;
}
