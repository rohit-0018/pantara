// accounts.savePreferences — what a person came for, saved a step at a time and merged (0054; Kirill 2026-10-21, stages 2, 4 and 5)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { CURRENCIES } from "@/core/money";
import { INTENTS, SUBSECTOR_IDS, FUND_STAGES, ACCEPT_KINDS, CHEQUE_BANDS } from "../wants";

const ids = <T extends readonly { id: string }[]>(l: T) => l.map((x) => x.id) as [T[number]["id"], ...T[number]["id"][]];
const set = <T extends z.ZodTypeAny>(t: T) => z.array(t).max(40).transform((a) => [...new Set(a)] as z.infer<T>[]);
const note = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`).transform((s) => s || null);

export const PreferencesInput = z.object({
  intents: set(z.enum(ids(INTENTS))), intent_note: note(300), intent_other: note(160),
  sectors: set(z.string().regex(/^[A-Z]{2}$/)), subsectors: set(z.string().refine((s) => SUBSECTOR_IDS.has(s), "Not one of the sub-sectors.")),
  fund_stages: set(z.enum(FUND_STAGES)), fund_industries: set(z.string().regex(/^[A-Z]{2}$/)), need_note: note(300),
  min_job_minor: z.bigint().nonnegative().nullable(), min_job_currency: z.enum(CURRENCIES).nullable(),
  accept_kinds: set(z.enum(ids(ACCEPT_KINDS))), cheque_band: z.enum(ids(CHEQUE_BANDS)).nullable(),
}).partial();
export type Preferences = z.infer<typeof PreferencesInput>;

export const savePreferences = defineAct({
  name: "accounts.savePreferences",
  input: PreferencesInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const fields = [...(input.sectors ?? []), ...(input.fund_industries ?? [])];
    if (fields.length) {
      const known = new Set((await tx.selectFrom("fields").select("id").where("id", "in", fields).execute()).map((f) => f.id));
      if (fields.some((f) => !known.has(f))) throw new Refused("One of those sectors is not on Pantara.", "unknown-field");
    }
    const row = { ...input, min_job_minor: input.min_job_minor === undefined ? undefined : input.min_job_minor?.toString() ?? null, updated_at: new Date() };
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
