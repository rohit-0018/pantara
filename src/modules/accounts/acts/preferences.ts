// accounts.savePreferences — what a person came for, saved a step at a time and merged (0054; Kirill 2026-10-21, stages 2, 4 and 5)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { CURRENCIES } from "@/core/money";
import { MAX_MORE_INDUSTRIES, MAX_WORK_FIELDS } from "@/core/industries";
import { INTENTS, FUND_STAGES, ACCEPT_KINDS, CHEQUE_BANDS } from "../wants";

const ids = <T extends readonly { id: string }[]>(l: T) => l.map((x) => x.id) as [T[number]["id"], ...T[number]["id"][]];
const set = <T extends z.ZodTypeAny>(t: T) => z.array(t).max(40).transform((a) => [...new Set(a)] as z.infer<T>[]);
const note = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`).transform((s) => s || null);

export const PreferencesInput = z.object({
  intents: set(z.enum(ids(INTENTS))), intent_note: note(300), intent_other: note(160),
  // fields of work, as a worker picks them (up to five, item 76); the old sub-sectors are sub-brackets of their own now (0166)
  sectors: z.array(z.string().regex(/^[A-Z]{2}$/)).max(MAX_WORK_FIELDS, `Pick up to ${MAX_WORK_FIELDS} fields of work.`).transform((a) => [...new Set(a)]),
  // an owner's industry: the main sub-bracket first and up to two more (item 74.3), and their own words when none fits
  industries: z.array(z.string().trim().min(2).max(60)).max(1 + MAX_MORE_INDUSTRIES, `Pick one main industry and up to ${MAX_MORE_INDUSTRIES} more.`).transform((a) => [...new Set(a)]),
  industry_other: note(80),
  // the industries an investor backs: brackets or sub-brackets
  fund_stages: set(z.enum(FUND_STAGES)), fund_industries: set(z.string().trim().min(2).max(60)), need_note: note(300),
  min_job_minor: z.bigint().nonnegative().nullable(), min_job_currency: z.enum(CURRENCIES).nullable(),
  accept_kinds: set(z.enum(ids(ACCEPT_KINDS))), cheque_band: z.enum(ids(CHEQUE_BANDS)).nullable(),
  monthly_budget_minor: z.bigint().nonnegative().nullable(), monthly_budget_currency: z.enum(CURRENCIES).nullable(),
}).partial();
export type Preferences = z.infer<typeof PreferencesInput>;

export const savePreferences = defineAct({
  name: "accounts.savePreferences",
  input: PreferencesInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (input.sectors?.length) {
      const known = await tx.selectFrom("fields").select(["id", "retired_to"]).where("id", "in", input.sectors).execute();
      if (input.sectors.some((f) => !known.some((k) => k.id === f && !k.retired_to))) throw new Refused("One of those fields of work is not on Pantara. Pick from the list.", "unknown-field");
    }
    const industries = [...(input.industries ?? []), ...(input.fund_industries ?? [])];
    if (industries.length) {
      const subs = await tx.selectFrom("industries").select("id").where("id", "in", industries).execute();
      const brackets = await tx.selectFrom("industry_brackets").select("id").where("id", "in", industries).execute();
      const known = new Set([...subs, ...brackets].map((r) => r.id));
      if ((input.industries ?? []).some((i) => !subs.some((x) => x.id === i)) || (input.fund_industries ?? []).some((i) => !known.has(i))) throw new Refused("One of those industries is not on Pantara. Pick from the list.", "unknown-industry");
    }
    const row = { ...input, min_job_minor: input.min_job_minor === undefined ? undefined : input.min_job_minor?.toString() ?? null, monthly_budget_minor: input.monthly_budget_minor === undefined ? undefined : input.monthly_budget_minor?.toString() ?? null, updated_at: new Date() };
    await tx.insertInto("onboarding_preferences").values({ person_id: actor.personId, ...row })
      .onConflict((oc) => oc.column("person_id").doUpdateSet(row)).execute();
    await emit({ name: "person.preferences_saved", subjectType: "person", subjectId: actor.personId, data: { keys: Object.keys(input) } });
    return did("Saved. You can change it any time in Settings.", { href: "/settings#preferences" });
  },
});

/** Best quality on or off for the account, so everyone on one login sees the same (owner 2026-12-05). */
export const setBestQuality = defineAct({
  name: "accounts.setBestQuality",
  input: z.object({ on: z.boolean() }),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await tx.updateTable("persons").set({ best_quality: input.on, updated_at: new Date() }).where("id", "=", actor.personId).execute();
    await emit({ name: "person.best_quality_set", subjectType: "person", subjectId: actor.personId, data: { on: input.on } });
    return did(input.on ? "Best quality on." : "Best quality off.");
  },
});
