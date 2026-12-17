// THE authorisation helper. Every act calls may() (SPEC §Security · U1). Rules are a table.
import { Refused } from "./errors";
import type { Actor, Role } from "./session";

const RANK: Record<Role, number> = { viewer: 0, manager: 1, owner: 2 };

export function roleAtLeast(actor: Actor, role: Role): boolean {
  return actor.role !== null && RANK[actor.role] >= RANK[role];
}

/** A company's state reason, ready to sit mid-sentence: the operator's own full stop is dropped so it never reads ".." (G.md D12). */
export function stateReason(actor: Pick<Actor, "companyStateReason">): string {
  return (actor.companyStateReason ?? "").trim().replace(/[.!?\s]+$/, "") || "no reason was recorded";
}

export type Rule<S> = (ctx: { actor: Actor; subject: S }) => true | string;

/** A person's part in one project (Checklist 96): one owner; managers run it day to day; members work on the bricks given to them; viewers
 *  read what is shared and comment; an invited company sees what is shared with it and its own bricks. null: not on the project. */
export type ProjectRole = "owner" | "manager" | "member" | "viewer" | "company";
export type ProjectSubject = { role: ProjectRole | null; closed?: boolean };
const projectClosed = (s: ProjectSubject) => (s.closed ? "This project is closed: it can be read, not changed." : null);
const notRunning = (role: ProjectRole | null) => role === "member" ? "A member works on the bricks given to them; posting, spending and running the project are for the owner and managers."
  : role === "viewer" ? "A viewer reads and comments; changes are for the owner and managers."
  : role === "company" ? "An invited company works on its own bricks; the project is run by its owner and managers." : "You are not on this project.";

/** A rule returns true, or the sentence that explains the refusal. */
export const rules = {
  // ── accounts / companies ──
  "person.self": (({ actor }) => actor.personId ? true : "You are not signed in.") as Rule<unknown>,
  "session.own": (({ actor }) => actor.sessionId ? true : "You are not signed in.") as Rule<unknown>,
  "company.act": (({ actor }) => !actor.companyId ? "Pick a company first." : roleAtLeast(actor, "manager") ? true : "A viewer reads; ask an owner or a manager to act for the company.") as Rule<unknown>,
  // Contacts (design/42): a member of a company keeps them, any role; a private contact is its owner's alone
  "crm.keep": (({ actor }) => actor.companyId ? true : "Pick a company first: contacts are kept by a company.") as Rule<unknown>,
  "crm.contact": (({ actor, subject }) => subject.companyId !== actor.companyId ? "That contact is not your company's." : subject.private && subject.ownerId !== actor.personId ? "That contact is private to the teammate who keeps it." : true) as Rule<{ companyId: string; ownerId: string; private: boolean }>,
  // the company a verified-tier act writes for must be live: a suspended, removed or closed one acts for nothing (24 A-1)
  "company.live": (({ actor }) => !actor.companyId ? "Pick a company first." : actor.companyState === "active" || actor.companyState === "restricted" ? true : `${actor.companyName ?? "This company"} is ${actor.companyState}: ${stateReason(actor)}. Nothing can be done as it until that changes.`) as Rule<unknown>,
  "company.edit": (({ actor }) => roleAtLeast(actor, "manager") ? true : "Only an owner or a manager can change the company.") as Rule<unknown>,
  // SPEC §People inside a company (l.35): a manager posts, accepts and messages; the record, its proof, vouches and appeals are the owner's (Q25)
  "company.record": (({ actor }) => !actor.companyId ? "Pick a company first." : actor.role === "owner" ? true : actor.role === "manager" ? "Only an owner can change the company's record, its documents, vouches and appeals; a manager posts, accepts and messages." : "A viewer reads; ask an owner to change the company's record.") as Rule<unknown>,
  "company.manage_members": (({ actor }) => actor.role === "owner" ? true : "Only an owner can change who is on the account.") as Rule<unknown>,
  // SPEC §People inside a company: a manager posts, accepts and messages; money out and the plan are the owner's (26 Q-2)
  "company.money": (({ actor }) => actor.role === "owner" ? true : "Only an owner can manage payouts and where money is paid.") as Rule<unknown>,
  "company.limits": (({ actor }) => actor.role === "owner" ? true : "Only an owner sets how far managers may go.") as Rule<unknown>, // budget pots (Checklist 15)
  // a repeating plan posts its jobs on its own only when an owner switches that on (Checklist Part 5 item 58.2)
  "plan.autoPost": (({ actor, subject }) => subject.companyId !== actor.companyId ? "That plan is not your company's." : actor.role === "owner" ? true : "Only an owner lets a repeating plan post its jobs on its own.") as Rule<{ companyId: string }>,
  // a project's briefs and alerts are told to the owner, so the owner sets them (Checklist 38)
  "project.alerts": (({ actor, subject }) => subject.companyId !== actor.companyId ? "That project is not your company's." : actor.role === "owner" ? true : "Only an owner changes a project's briefs and alerts.") as Rule<{ companyId: string }>,
  // ── project roles (Checklist 96-97): the role is read by projects/role-queries and handed in; Pantara AI is never one ──
  "project.read": (({ subject }) => subject.role ? true : "You are not on this project.") as Rule<ProjectSubject>,
  "project.run": (({ subject }) => projectClosed(subject) ?? (subject.role === "owner" || subject.role === "manager" ? true : notRunning(subject.role))) as Rule<ProjectSubject>,
  "project.own": (({ subject }) => projectClosed(subject) ?? (subject.role === "owner" ? true : subject.role ? "Only the project's owner can do that: change how it pays, raise its limits, add or remove managers, or hand over or close the project." : "You are not on this project.")) as Rule<ProjectSubject>,
  "project.people": (({ subject }) => {
    const shut = projectClosed(subject); if (shut) return shut;
    if (subject.role === "owner") return subject.target === "owner" ? "There is one owner: hand the project over instead." : true;
    if (subject.role === "manager") return subject.target === "owner" || subject.target === "manager" ? "Only the project's owner adds or removes managers, or the owner." : true;
    if (subject.role === "company") return subject.target === "member" && subject.ownPeople ? true : "An invited company adds only its own people, and only to its own bricks.";
    return subject.role ? "Only the owner or a manager invites people to the project." : "You are not on this project.";
  }) as Rule<ProjectSubject & { target: ProjectRole; ownPeople?: boolean }>,
  "project.brick": (({ subject }) => projectClosed(subject) ?? (subject.role === "owner" || subject.role === "manager" || ((subject.role === "member" || subject.role === "company") && subject.hand) ? true
    : subject.role === "member" || subject.role === "company" ? "This brick is not given to you: you work on the bricks given to you." : subject.role === "viewer" ? "A viewer reads and comments; changes are for the people working on the project." : "You are not on this project.")) as Rule<ProjectSubject & { hand: boolean }>,
  "project.suggest": (({ subject }) => projectClosed(subject) ?? (subject.role === "owner" || subject.role === "manager" || subject.role === "member" ? true : subject.role ? "Only people working on the project suggest jobs." : "You are not on this project.")) as Rule<ProjectSubject>,
  "project.chat": (({ subject }) => projectClosed(subject) ?? (subject.role === "owner" || subject.role === "manager" || subject.role === "member" ? true : subject.role ? "The project's chat is for the people working on it; you can comment." : "You are not on this project.")) as Rule<ProjectSubject>,
  "project.comment": (({ subject }) => projectClosed(subject) ?? (subject.role ? true : "You are not on this project.")) as Rule<ProjectSubject>,
  "company.plan": (({ actor }) => actor.role === "owner" ? true : "Only an owner can change the plan.") as Rule<unknown>,
  // what leaves Pantara (a shared result, a plan others may copy, the business's accounts in the outcomes library) is the owner's yes (Part 5 items 72-74)
  "company.share": (({ actor }) => !actor.companyId ? "Pick a company first." : actor.role === "owner" ? true : "Only an owner decides what the company shares outside it.") as Rule<unknown>,
  // a key lets another AI tool send work as the company, so only an owner makes or revokes one (Part 5 item 75)
  "company.api": (({ actor }) => !actor.companyId ? "Pick a company first." : actor.role === "owner" ? true : "Only an owner can make or revoke keys for other AI tools.") as Rule<unknown>,
  "company.transfer": (({ actor }) => actor.role === "owner" ? true : "Only an owner can hand the account over.") as Rule<unknown>,
  "membership.remove": (({ actor, subject }) => {
    if (actor.role !== "owner") return "Only an owner can remove somebody.";
    if (subject.personId === actor.personId) return "Hand ownership over before removing yourself.";
    return true;
  }) as Rule<{ personId: string; role: Role }>,
  "membership.change_role": (({ actor, subject }) => {
    if (actor.role !== "owner") return "Only an owner can change a role.";
    return true; // an owner may step down while another owner remains; the 0001 trigger refuses the last one (27 P-3)
  }) as Rule<{ personId: string; role: Role; to: Role }>,
  // anyone may leave a company they are on; the last owner is held by the 0001 trigger and told to hand over first (27 P-3)
  "membership.leave": (({ actor }) => actor.companyId ? true : "Pick a company first.") as Rule<unknown>,
  "session.end": (({ actor, subject }) => subject.personId === actor.personId ? true : "That session is not yours.") as Rule<{ personId: string }>,
  "operator": (({ actor }) => actor.operator ? true : "Not found.") as Rule<unknown>,
  // ── the Wire: a restricted company is told it "cannot post jobs or Wire posts", so posts, replies, quotes and offers stop (27 S-5) ──
  "feed.post": (({ actor }) => {
    if (!actor.companyId) return "Pick a company first.";
    if (!roleAtLeast(actor, "manager")) return "A viewer reads; ask an owner or a manager to act for the company.";
    if (actor.companyState === "restricted") return `Your company is restricted: ${stateReason(actor)}. Posting to the Wire is off until an operator lifts it; appeal from Help.`;
    return true;
  }) as Rule<unknown>,
  // ── jobs (SPEC §Posting · 1, §A job · 9, U1) ──
  "job.post": (({ actor }) => {
    if (!roleAtLeast(actor, "manager")) return "Only an owner or a manager can post work.";
    if (actor.companyState === "restricted") return `Your company is restricted: ${stateReason(actor)}. Posting is off until an operator lifts it; appeal from Help.`;
    return true;
  }) as Rule<unknown>,
  "job.poster": (({ actor, subject }) => {
    if (subject.companyId !== actor.companyId) return "Only the company that posted this job can do that.";
    if (!roleAtLeast(actor, "manager")) return "Only an owner or a manager can do that.";
    return true;
  }) as Rule<{ companyId: string }>,
  "job.holder": (({ actor, subject }) => {
    if (!subject.holderCompanyId || subject.holderCompanyId !== actor.companyId) return "Only the company holding this job can do that.";
    if (!roleAtLeast(actor, "manager")) return "Only an owner or a manager can do that.";
    return true;
  }) as Rule<{ holderCompanyId: string | null }>,
  "job.party": (({ actor, subject }) => {
    if (subject.companyId !== actor.companyId && subject.holderCompanyId !== actor.companyId) return "Only the poster or the holder can do that.";
    if (!roleAtLeast(actor, "manager")) return "Only an owner or a manager can do that.";
    return true;
  }) as Rule<{ companyId: string; holderCompanyId: string | null }>,
  "job.accept": (({ actor, subject }) => {
    if (subject.companyId === actor.companyId) return "You posted this job; you cannot hold it too.";
    if (!roleAtLeast(actor, "manager")) return "Only an owner or a manager can accept work.";
    if (actor.companyState === "restricted") return `Your company is restricted: ${stateReason(actor)}. Accepting is off until that is lifted.`;
    if (!subject.identityPassed) return "Pass an identity check before accepting work (Settings → Verification), or set up getting paid with Stripe (Money → Payouts), which checks who you are.";
    return jobNeeds(subject)?.why ?? true;
  }) as Rule<{ companyId: string; fieldId: string; identityPassed: boolean; investorPassed: boolean; requiresLicence: string | null; hasLicence: boolean }>,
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
/** What this job itself asks of whoever takes it, beyond being able to take work at all: a passed investor check for a Capital job, a
 *  confirmed licence where the field needs one. Part of job.accept above, and read on its own by the Market's cards, which lock a job
 *  for a member it asks more of (`label` is the card's short line, `why` the rule's sentence), so the card and Accept never disagree. */
export function jobNeeds(subject: { fieldId: string; investorPassed: boolean; requiresLicence: string | null; hasLicence: boolean }): { label: string; why: string } | null {
  if (subject.fieldId === "CP" && !subject.investorPassed) return { label: "Needs an investor check", why: "Capital jobs need a passed investor check for your company that has not lapsed (Settings → Verification)." };
  if (subject.requiresLicence && !subject.hasLicence) {
    const kind = subject.requiresLicence.length <= 4 ? subject.requiresLicence.toUpperCase() : subject.requiresLicence.replace(/-/g, " ");
    return { label: `Needs the ${kind} licence`, why: `This field needs a confirmed ${subject.requiresLicence} licence on your record.` };
  }
  return null;
}

/** The reason once per page: the first closed form says why, every later one on the same render gives way silently. */
export function sayOnce(gate: { ok: true } | { ok: false; why: string }): () => { ok: true } | { ok: false; why: string } {
  let said = false;
  return () => { if (gate.ok) return gate; if (said) return { ok: false, why: "" }; said = true; return gate; };
}

export function allowed<A extends Action>(actor: Actor | null, action: A, subject: SubjectOf<A>): { ok: true } | { ok: false; why: string } {
  if (!actor) return { ok: false, why: "Sign in to do this." };
  const verdict = (rules[action] as Rule<SubjectOf<A>>)({ actor, subject });
  return verdict === true ? { ok: true } : { ok: false, why: verdict };
}

