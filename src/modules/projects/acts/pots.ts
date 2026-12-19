// projects.setPot / removePot / undoPotChange / setManagerLimit: a project's budget pots and who may set them (Checklist items 9, 11-15, 45).
// The owner sets anything; a manager sets pots and their per-item rule only up to what the owner allows (company_limits). Every change is an
// event on the project, read on its Activity and beside the pots, and the owner can undo it. Members and viewers cannot set them.
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES, fmt } from "@/core/money";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { roleIn } from "../role-queries";

const Minor = z.union([z.bigint(), z.string().regex(/^\d{1,15}$/), z.number().int().nonnegative()]).transform((v) => BigInt(v));
export const SetPotInput = z.object({
  projectId: z.string().uuid(),
  /** the pot to change; none: a new pot */ potId: z.string().uuid().nullish(),
  /** the plan it covers; null: the rest of the project */ planId: z.string().uuid().nullish(),
  name: z.string().trim().min(1).max(60),
  sizeMinor: Minor, currency: z.enum(CURRENCIES), period: z.enum(["month", "once"]),
  carryOver: z.boolean().default(false), askAboveMinor: Minor.default(0n),
});
const PotIdInput = z.object({ potId: z.string().uuid() });
const IdeaInput = z.object({ projectId: z.string().uuid(), kind: z.enum(["site_watch", "ai_answers", "site_rule"]) });
const UndoInput = z.object({ projectId: z.string().uuid(), eventId: z.string().uuid() });
const LimitInput = z.object({ minor: Minor, currency: z.enum(CURRENCIES) });

type PotRow = { id: string; plan_id: string | null; name: string; size_minor: string; currency: string; period: string; carry_over: boolean; ask_above_minor: string; suggested?: boolean };
const snap = (p: { id: string; plan_id: string | null; name: string; size_minor: string | bigint; currency: string; period: string; carry_over: boolean; ask_above_minor: string | bigint; suggested?: boolean }): PotRow =>
  ({ id: p.id, plan_id: p.plan_id, name: p.name, size_minor: String(p.size_minor), currency: p.currency, period: p.period, carry_over: p.carry_over, ask_above_minor: String(p.ask_above_minor), suggested: p.suggested ?? false });

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id }); // an owner or a manager of the project's company (item 15)
  const r = await roleIn(p.id, actor, tx); // named members and viewers do not run the project (Checklist 96)
  may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  return p;
}

/** A manager sets a pot and its per-item rule only up to what the owner allows; the owner is not held to it. */
export async function withinManagerLimit(tx: Tx, actor: Actor, companyId: string, amounts: bigint[], currency: string, what = "pots") {
  if (actor.role === "owner") return;
  const l = await tx.selectFrom("company_limits").select(["managers_up_to_minor", "currency"]).where("company_id", "=", companyId).executeTakeFirst();
  const cap = BigInt(l?.managers_up_to_minor ?? 0), capCurrency = l?.currency ?? "GBP";
  if (cap === 0n) throw new Refused(`An owner has not let managers set ${what} yet. Ask an owner to set how far managers may go.`, "manager-limit");
  if (capCurrency !== currency) throw new Refused(`Managers may set ${what} in ${capCurrency} only, as the owner allowed.`, "manager-limit");
  if (amounts.some((a) => a > cap)) throw new Refused(`Managers may set ${what === "pots" ? "a pot" : what} up to ${fmt(cap, capCurrency)}, as the owner allowed.`, "manager-limit");
}

export const setPot = defineAct({
  name: "projects.setPot",
  input: SetPotInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    if (input.askAboveMinor > input.sizeMinor && input.sizeMinor > 0n) throw new Refused("The per-item limit cannot be more than the pot.", "invalid");
    await withinManagerLimit(tx, actor, p.company_id, [input.sizeMinor, input.askAboveMinor], input.currency);
    if (input.planId) {
      const plan = await tx.selectFrom("studio_plans").select("id").where("id", "=", input.planId).where("company_id", "=", p.company_id)
        .where((eb) => eb.or([eb("project_id", "=", p.id), eb.exists(eb.selectFrom("assistant_threads as t").select("t.id").where("t.project_id", "=", p.id).whereRef("t.company_id", "=", "studio_plans.company_id").where(sql<boolean>`studio_plans.id = any(t.plan_ids)`))]))
        .executeTakeFirst();
      if (!plan) throw new Refused("That plan is not in this project. A pot never spans projects.", "not-found");
    }
    const before = input.potId ? await tx.selectFrom("project_pots").selectAll().where("id", "=", input.potId).where("project_id", "=", p.id).forUpdate().executeTakeFirst() : null;
    if (input.potId && !before) throw new Refused("No such pot.", "not-found");
    const clash = await tx.selectFrom("project_pots").select("id").where("project_id", "=", p.id).where((eb) => (input.planId ? eb("plan_id", "=", input.planId) : eb("plan_id", "is", null))).executeTakeFirst();
    if (clash && clash.id !== input.potId) throw new Refused(input.planId ? "That plan has a pot already. Change it instead." : "The project has a pot for the rest of its jobs already.", "exists");
    const values = { plan_id: input.planId ?? null, name: input.name, size_minor: input.sizeMinor.toString(), currency: input.currency, period: input.period, carry_over: input.carryOver, ask_above_minor: input.askAboveMinor.toString(), updated_at: new Date() };
    const id = before?.id ?? uuidv7();
    const said = `${input.name}: ${fmt(input.sizeMinor, input.currency)}${input.period === "month" ? " a month" : ""}. Pantara holds no money in it; it is the most the project spends there.`;
    // a save that changes nothing is no change: no event, no Undo, no second warning (QA 15 Dec R-12)
    const same = (k: keyof typeof values) => String(before?.[k as keyof typeof before] ?? "") === String(values[k] ?? "");
    if (before && !before.suggested && (["plan_id", "name", "size_minor", "currency", "period", "carry_over", "ask_above_minor"] as const).every(same)) return did(said, { href: `/projects/${p.code}#pots`, shows: { potId: id } });
    const moved = !before || !(["plan_id", "size_minor", "currency", "period", "carry_over"] as const).every(same); // what moves the share used
    // saving a suggested pot keeps it: the owner set it (Checklist 31)
    if (before) await tx.updateTable("project_pots").set({ ...values, suggested: false, ...(moved && { warned_for: null }) }).where("id", "=", id).execute();
    else await tx.insertInto("project_pots").values({ id, project_id: p.id, company_id: p.company_id, ...values }).execute();
    await emit({ name: "pot.set", subjectType: "project", subjectId: p.id, data: { potId: id, name: input.name, before: before ? snap(before) : null, after: snap({ id, ...values }) } });
    return did(said, { href: `/projects/${p.code}#pots`, shows: { potId: id } });
  },
});

/** The owner keeps a pot "Make it a project" suggested (Checklist 31): from now on it counts, warns at 80% and bounds what a Rule starts. */
export const keepPot = defineAct({
  name: "projects.keepPot",
  input: PotIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const pot = await tx.selectFrom("project_pots").selectAll().where("id", "=", input.potId).forUpdate().executeTakeFirst();
    if (!pot) throw new Refused("No such pot.", "not-found");
    const p = await ownProject(tx, actor, pot.project_id);
    if (!pot.suggested) return did(`${pot.name} is kept already.`, { href: `/projects/${p.code}#pots` });
    await withinManagerLimit(tx, actor, p.company_id, [BigInt(pot.size_minor), BigInt(pot.ask_above_minor)], pot.currency);
    await tx.updateTable("project_pots").set({ suggested: false, updated_at: new Date() }).where("id", "=", pot.id).execute();
    await emit({ name: "pot.kept", subjectType: "project", subjectId: p.id, data: { potId: pot.id, name: pot.name, after: snap({ ...pot, suggested: false }) } });
    return did(`${pot.name} is kept: ${fmt(BigInt(pot.size_minor), pot.currency)}${pot.period === "month" ? " a month" : ""}. Pantara holds no money in it; it is the most this plan spends.`, { href: `/projects/${p.code}#pots` });
  },
});

/** The owner puts a suggested switch aside ("Not now", Checklist 31); it can be switched on where it lives at any time. */
export const dismissSwitchIdea = defineAct({
  name: "projects.dismissSwitchIdea",
  input: IdeaInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const idea = await tx.selectFrom("project_switch_ideas").select(["kind", "dismissed_at"]).where("project_id", "=", p.id).where("kind", "=", input.kind).forUpdate().executeTakeFirst();
    if (!idea) throw new Refused("No such suggestion.", "not-found");
    if (!idea.dismissed_at) {
      await tx.updateTable("project_switch_ideas").set({ dismissed_at: new Date() }).where("project_id", "=", p.id).where("kind", "=", input.kind).execute();
      await emit({ name: "project.switch_idea_dismissed", subjectType: "project", subjectId: p.id, data: { kind: input.kind } });
    }
    return did("Put aside. You can still switch it on where it lives.", { href: `/projects/${p.code}#switches` });
  },
});

export const removePot = defineAct({
  name: "projects.removePot",
  input: PotIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const pot = await tx.selectFrom("project_pots").selectAll().where("id", "=", input.potId).executeTakeFirst();
    if (!pot) throw new Refused("No such pot.", "not-found");
    const p = await ownProject(tx, actor, pot.project_id);
    await withinManagerLimit(tx, actor, p.company_id, [BigInt(pot.size_minor)], pot.currency);
    await tx.deleteFrom("project_pots").where("id", "=", pot.id).execute();
    await emit({ name: "pot.removed", subjectType: "project", subjectId: p.id, data: { potId: pot.id, name: pot.name, before: snap(pot), after: null } });
    return did(`The pot ${pot.name} is removed. Its jobs are counted in no pot until you set one.`, { href: `/projects/${p.code}#pots` });
  },
});

/** The owner undoes a change to a pot (item 15): the pot goes back to what it was before that change, or away if the change made it. */
export const undoPotChange = defineAct({
  name: "projects.undoPotChange",
  input: UndoInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    if (actor.role !== "owner") throw new Refused("Only an owner can undo a change to a pot.", "forbidden");
    const e = await tx.selectFrom("events").select(["id", "name", "data"]).where("id", "=", input.eventId).where("subject_type", "=", "project").where("subject_id", "=", p.id).where("name", "in", ["pot.set", "pot.removed"]).executeTakeFirst();
    if (!e) throw new Refused("That change is not one that can be undone here.", "not-found");
    const done = await tx.selectFrom("events").select("id").where("subject_id", "=", p.id).where("name", "=", "pot.undone").where(({ eb: x, ref }) => x(ref("data"), "@>", JSON.stringify({ eventId: e.id }) as never)).executeTakeFirst();
    if (done) throw new Refused("That change is undone already.", "done");
    const d = e.data as { potId: string; name: string; before: PotRow | null; after: PotRow | null };
    const later = await tx.selectFrom("events").select("id").where("subject_type", "=", "project").where("subject_id", "=", p.id).where("name", "in", ["pot.set", "pot.removed", "pot.undone"])
      .where(({ eb: x, ref }) => x(ref("data"), "@>", JSON.stringify({ potId: d.potId }) as never)).where("id", ">", e.id).executeTakeFirst();
    if (later) throw new Refused("The pot changed again since. Undo the newest change first.", "stale");
    const now = await tx.selectFrom("project_pots").selectAll().where("id", "=", d.potId).forUpdate().executeTakeFirst();
    if (d.before) {
      const b = d.before, values = { plan_id: b.plan_id, name: b.name, size_minor: b.size_minor, currency: b.currency, period: b.period, carry_over: b.carry_over, ask_above_minor: b.ask_above_minor, suggested: b.suggested ?? false, updated_at: new Date(), warned_for: null }; // Undo brings a suggested pot back suggested (QA 17 Dec E1, E2)
      if (now) await tx.updateTable("project_pots").set(values).where("id", "=", d.potId).execute();
      else await tx.insertInto("project_pots").values({ id: d.potId, project_id: p.id, company_id: p.company_id, ...values }).execute();
    } else if (now) await tx.deleteFrom("project_pots").where("id", "=", d.potId).execute();
    await emit({ name: "pot.undone", subjectType: "project", subjectId: p.id, data: { eventId: e.id, potId: d.potId, name: d.name, before: now ? snap(now) : null, after: d.before } });
    return did(d.before ? `${d.name} is back to what it was.` : `${d.name} is taken away again.`, { href: `/projects/${p.code}#pots` });
  },
});

/** How far a manager may set a pot or its per-item rule (item 15). The owner's alone. */
export const setManagerLimit = defineAct({
  name: "projects.setManagerLimit",
  input: LimitInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.limits", null);
    const co = actor.companyId!;
    await tx.insertInto("company_limits").values({ company_id: co, managers_up_to_minor: input.minor.toString(), currency: input.currency, updated_at: new Date() })
      .onConflict((oc) => oc.column("company_id").doUpdateSet({ managers_up_to_minor: input.minor.toString(), currency: input.currency, updated_at: new Date() })).execute();
    await emit({ name: "company.limits_set", subjectType: "company", subjectId: co, data: { managersUpTo: input.minor.toString(), currency: input.currency } });
    return did(input.minor === 0n ? "Managers cannot set pots until you allow it." : `Managers may set pots and their per-item limit up to ${fmt(input.minor, input.currency)}.`);
  },
});
