import { randomBytes } from "node:crypto";

/** A refusal: the act did nothing and says what is missing. Never a crash. */
export class Refused extends Error {
  constructor(public readonly why: string, public readonly code: string = "refused") {
    super(why);
    this.name = "Refused";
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
