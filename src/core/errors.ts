import { randomBytes } from "node:crypto";

/** A refusal: the act did nothing and says what is missing. Never a crash. */
export class Refused extends Error {
  /** Work that must outlive the refusal (a counted miss): run by the act once its transaction has rolled back, on a free connection (24 L-1). */
  afterRollback?: () => Promise<void>;
  constructor(public readonly why: string, public readonly code: string = "refused", opts: { afterRollback?: () => Promise<void> } = {}) {
    super(why);
    this.name = "Refused";
    if (opts.afterRollback) this.afterRollback = opts.afterRollback;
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
