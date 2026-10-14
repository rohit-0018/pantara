// THE authorisation helper. Every act calls may() (SPEC §Security · U1). Rules are a table.
import { Refused } from "./errors";
import type { Actor, Role } from "./session";

const RANK: Record<Role, number> = { viewer: 0, manager: 1, owner: 2 };

export function roleAtLeast(actor: Actor, role: Role): boolean {
  return actor.role !== null && RANK[actor.role] >= RANK[role];
}

export type Rule<S> = (ctx: { actor: Actor; subject: S }) => true | string;

/** A rule returns true, or the sentence that explains the refusal. */
export const rules = {
  // ── accounts / companies ──
  "person.self": (({ actor }) => actor.personId ? true : "You are not signed in.") as Rule<unknown>,
  "company.act": (({ actor }) => actor.companyId ? true : "Pick a company first.") as Rule<unknown>,
  "company.edit": (({ actor }) => roleAtLeast(actor, "manager") ? true : "Only an owner or a manager can change the company.") as Rule<unknown>,
  "company.manage_members": (({ actor }) => actor.role === "owner" ? true : "Only an owner can change who is on the account.") as Rule<unknown>,
  "company.transfer": (({ actor }) => actor.role === "owner" ? true : "Only an owner can hand the account over.") as Rule<unknown>,
  "membership.remove": (({ actor, subject }) => {
    if (actor.role !== "owner") return "Only an owner can remove somebody.";
    if (subject.personId === actor.personId) return "Hand ownership over before removing yourself.";
    return true;
  }) as Rule<{ personId: string; role: Role }>,
  "membership.change_role": (({ actor, subject }) => {
    if (actor.role !== "owner") return "Only an owner can change a role.";
    if (subject.personId === actor.personId && subject.to !== "owner") return "Hand ownership over before stepping down.";
    return true;
  }) as Rule<{ personId: string; role: Role; to: Role }>,
  "session.end": (({ actor, subject }) => subject.personId === actor.personId ? true : "That session is not yours.") as Rule<{ personId: string }>,
  "operator": (({ actor }) => actor.operator ? true : "Not found.") as Rule<unknown>,
} as const;

export type Action = keyof typeof rules;
type SubjectOf<A extends Action> = (typeof rules)[A] extends Rule<infer S> ? S : never;

/** Throws Refused with the rule's sentence. */
export function may<A extends Action>(actor: Actor, action: A, subject: SubjectOf<A>): void {
  const rule = rules[action] as Rule<SubjectOf<A>>;
  const verdict = rule({ actor, subject });
  if (verdict !== true) throw new Refused(verdict, action === "operator" ? "not-found" : "not-allowed");
}

/** Non-throwing form for rendering controls (GUIDELINES §6). */
export function allowed<A extends Action>(actor: Actor | null, action: A, subject: SubjectOf<A>): { ok: true } | { ok: false; why: string } {
  if (!actor) return { ok: false, why: "Sign in to do this." };
  const verdict = (rules[action] as Rule<SubjectOf<A>>)({ actor, subject });
  return verdict === true ? { ok: true } : { ok: false, why: verdict };
}

/** Add rules from a module (keeps one table while letting modules own their rules). */
export function registerRules<T extends Record<string, Rule<never>>>(more: T): void {
  Object.assign(rules as Record<string, unknown>, more);
}
