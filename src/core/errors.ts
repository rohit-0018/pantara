import { randomBytes } from "node:crypto";

/** A refusal: the act did nothing and says what is missing. Never a crash. */
export class Refused extends Error {
  /** Work that must outlive the refusal (a counted miss): run by the act once its transaction has rolled back, on a free connection (24 L-1). */
  afterRollback?: () => Promise<void>;
  /** Where the refusal can be seen afterwards (a kept conversation): the form offers a link to it (25 T-18). */
  href?: string;
  /** The form field the refusal is about, so the form marks and focuses it (walkthrough 2026-10-24 P9, P11). */
  field?: string;
  constructor(public readonly why: string, public readonly code: string = "refused", opts: { afterRollback?: () => Promise<void>; href?: string; field?: string } = {}) {
    super(why);
    this.name = "Refused";
    if (opts.afterRollback) this.afterRollback = opts.afterRollback;
    if (opts.href) this.href = opts.href;
    if (opts.field) this.field = opts.field;
  }
}

/** A fault code a member can quote: PT-XXXXXX (design/10 §Logs). */
export function faultCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[(bytes[i] ?? 0) % alphabet.length];
  return `PT-${out}`;
}

export function isRefused(e: unknown): e is Refused {
  return e instanceof Refused;
}

/** A database error matched on what Postgres sets, SQLSTATE plus the constraint (or, for a bare raise, the exact message), never a
 *  substring of the text: "loop" or "last_owner" inside some other error must not turn it into a refusal (26 Q-27). */
export function isDbError(e: unknown, m: { code: string; constraint?: string; message?: string }): boolean {
  const x = e as { code?: unknown; constraint?: unknown; message?: unknown } | null;
  if (!x || typeof x !== "object" || x.code !== m.code) return false;
  if (m.constraint !== undefined && x.constraint !== m.constraint) return false;
  if (m.message !== undefined && x.message !== m.message) return false;
  return true;
}
