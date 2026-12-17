// companies.setIndustries / fillIndustryFromCodes / decideIndustryProposal — a company's industry (client checklist, Part 6 items 73-75):
// one main sub-bracket and up to two more, from the one list; "Something else" in a few words, filed by Pantara AI under the nearest
// sub-bracket; the company's registered activity codes filling it in; and an operator turning words many companies wrote into a sub-bracket.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { db, type Tx } from "@/core/db/client";
import { MAX_MORE_INDUSTRIES, PROPOSE_AFTER, SCHEMES, codeDigits, industriesForCodes, nearestIndustry, wordsKey, type Scheme } from "@/core/industries";
import { registry, isUkRegister } from "@/core/ports/registry";

const IndustryId = z.string().trim().min(2).max(60);
export const SetIndustriesInput = z.object({
  main: IndustryId.optional().or(z.literal("").transform(() => undefined)),
  more: z.array(IndustryId).max(MAX_MORE_INDUSTRIES, `Pick one main industry and up to ${MAX_MORE_INDUSTRIES} more.`).default([]),
  other: z.string().trim().max(80, "Keep it to a few words.").optional().transform((s) => s || undefined),
});

/** Files a company's own words: the nearest sub-bracket by rule (Pantara AI may move it later, companies/jobs.ts), and the words counted
 *  so that enough companies writing the same thing propose a new sub-bracket. Returns the sub-bracket it was filed under, if any. */
export async function fileWords(tx: Tx, companyId: string, words: string): Promise<string | null> {
  const choices = await tx.selectFrom("industries as i").innerJoin("industry_brackets as b", "b.id", "i.bracket_id").select(["i.id", "i.name", "b.name as bracket"]).execute();
  const filed = nearestIndustry(words, choices);
  const key = wordsKey(words);
  const row = { words, words_key: key, filed_to: filed, filed_by: "rules" as const, created_at: new Date() };
  await tx.insertInto("industry_notes").values({ company_id: companyId, ...row }).onConflict((oc) => oc.column("company_id").doUpdateSet(row)).execute();
  const n = Number((await tx.selectFrom("industry_notes").select((eb) => eb.fn.countAll<string>().as("n")).where("words_key", "=", key).executeTakeFirstOrThrow()).n);
  if (n >= PROPOSE_AFTER) {
    await tx.insertInto("industry_proposals").values({ id: uuidv7(), words_key: key, words, nearest_id: filed, companies: n })
      .onConflict((oc) => oc.column("words_key").doUpdateSet({ companies: n, updated_at: new Date() })).execute();
  }
  await enqueue("companies.fileIndustryNote", { companyId }, { tx });
  return filed;
}

async function liveIds(tx: Tx, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  return new Set((await tx.selectFrom("industries").select("id").where("id", "in", ids).execute()).map((r) => r.id));
}

/** The company's industries become exactly these, the first the main one. */
export async function writeIndustries(tx: Tx, companyId: string, ids: string[], source: "picked" | "register" | "filed") {
  await tx.deleteFrom("company_industries").where("company_id", "=", companyId).execute();
  if (ids.length) await tx.insertInto("company_industries").values(ids.map((id, i) => ({ company_id: companyId, industry_id: id, main: i === 0, source }))).execute();
}

export const setIndustries = defineAct({
  name: "companies.setIndustries",
  input: SetIndustriesInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    if (!input.main && !input.other) throw new Refused("Pick your main industry, or say it in a few words under Something else.", "no-industry", { field: "main" });
    await tx.selectFrom("companies").select("id").where("id", "=", actor.companyId!).forUpdate().executeTakeFirstOrThrow();
    const picked = [...new Set([input.main, ...input.more].filter((x): x is string => !!x))].slice(0, 1 + MAX_MORE_INDUSTRIES);
    const known = await liveIds(tx, picked);
    const bad = picked.find((id) => !known.has(id));
    if (bad) throw new Refused("That industry is not on the list. Pick one from it, or say yours under Something else.", "bad-industry", { field: "main" });
    let filed: string | null = null;
    if (input.other) filed = await fileWords(tx, actor.companyId!, input.other);
    else await tx.deleteFrom("industry_notes").where("company_id", "=", actor.companyId!).execute();
    // no main picked: the words are the main industry, filed under the nearest sub-bracket
    const ids = input.main ? picked : [...(filed ? [filed] : []), ...picked.filter((x) => x !== filed)].slice(0, 1 + MAX_MORE_INDUSTRIES);
    await writeIndustries(tx, actor.companyId!, ids, input.main ? "picked" : "filed");
    await emit({ name: "company.industries_changed", subjectType: "company", subjectId: actor.companyId!, data: { industries: ids, other: input.other ?? null, filed } });
    const says = !input.main && input.other
      ? filed ? "Saved. Pantara AI filed your words under the nearest industry; change it any time." : "Saved. Nothing on the list is near those words yet, so they are kept as you wrote them."
      : "Industry saved.";
    return did(says, { href: "/settings#company" });
  },
});

const Code = z.object({ scheme: z.enum(SCHEMES as [Scheme, ...Scheme[]]), code: z.string().trim().max(10).refine((c) => /^[0-9][0-9.]{1,7}$/.test(c), "An activity code is digits, like 56102 or 56.10.") });
export const FillFromCodesInput = z.object({
  /** typed by the company; none, and Pantara reads the register the company is filed in */
  codes: z.array(Code).max(8).default([]),
  /** "fill": only when the company has not picked its industry yet; "replace": the codes decide */
  mode: z.enum(["fill", "replace"]).default("replace"),
  __register: z.object({ scheme: z.literal("sic"), codes: z.array(z.string()).max(8), register: z.string() }).nullable().optional(),
  __problem: z.string().max(300).optional(),
});

export const fillIndustryFromCodes = defineAct({
  name: "companies.fillIndustryFromCodes",
  input: FillFromCodesInput,
  requires: "company",
  /** the register is read before the transaction opens, never while it holds a connection; typed codes need no read */
  async prepare(input, actor) {
    if (input.codes.length) return { ...input, __register: null, __problem: undefined };
    const r = registry();
    if (!r) return { ...input, __register: null, __problem: "Pantara cannot read the company register yet. Type your activity codes instead: you will find them on your register's page for your company." };
    const co = await db().selectFrom("companies").select(["registered_in", "registration_number"]).where("id", "=", actor.companyId!).executeTakeFirst();
    if (!co?.registration_number) return { ...input, __register: null, __problem: "Add your company number under Registration first, or type your activity codes." };
    if (!isUkRegister(co.registered_in)) return { ...input, __register: null, __problem: "Pantara reads only the UK register (Companies House) for now. Type your activity codes instead." };
    try {
      const got = await r.activityCodes(co.registered_in!, co.registration_number);
      if (!got) return { ...input, __register: null, __problem: "Companies House has no company with that number. Check it under Registration." };
      return { ...input, __register: { scheme: "sic" as const, codes: got.codes, register: got.register } };
    } catch { return { ...input, __register: null, __problem: "Companies House did not answer. Try again in a minute, or type your activity codes." }; }
  },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    if (input.__problem) throw new Refused(input.__problem, "no-register");
    const fromRegister = !input.codes.length;
    const codes: { scheme: Scheme; code: string }[] = fromRegister ? (input.__register?.codes ?? []).map((code) => ({ scheme: "sic" as const, code })) : input.codes;
    if (!codes.length) throw new Refused(fromRegister ? "The register lists no activity codes for your company. Pick your industry from the list." : "Type at least one activity code.", "no-codes");
    await tx.selectFrom("companies").select("id").where("id", "=", actor.companyId!).forUpdate().executeTakeFirstOrThrow();
    const source = fromRegister ? "register" as const : "said" as const;
    await tx.deleteFrom("company_activity_codes").where("company_id", "=", actor.companyId!).where("source", "=", source).execute();
    await tx.insertInto("company_activity_codes").values(codes.map((c) => ({ company_id: actor.companyId!, scheme: c.scheme, code: c.scheme === "nace" ? c.code : codeDigits(c.code), source })))
      .onConflict((oc) => oc.columns(["company_id", "scheme", "code"]).doUpdateSet({ source, read_at: new Date() })).execute();
    const list = await tx.selectFrom("industries").select(["id", "position", "sic", "nace", "naics"]).execute();
    const found = industriesForCodes(codes, list).slice(0, 1 + MAX_MORE_INDUSTRIES);
    if (!found.length) throw new Refused("None of those codes is on Pantara's list yet. Pick your industry from the list instead.", "no-match");
    const had = await tx.selectFrom("company_industries").select("industry_id").where("company_id", "=", actor.companyId!).where("source", "=", "picked").execute();
    if (input.mode === "fill" && had.length) return did("Codes saved. Your industry was already picked, so it stays as it is.", { href: "/settings#company" });
    await writeIndustries(tx, actor.companyId!, found, "register");
    await emit({ name: "company.industries_changed", subjectType: "company", subjectId: actor.companyId!, data: { industries: found, codes, source } });
    const where = fromRegister ? `from ${input.__register?.register ?? "the register"}` : "from your codes";
    return did(`Industry filled in ${where}. Change it any time.`, { href: "/settings#company" });
  },
});

export const DecideProposalInput = z.object({
  id: z.string().uuid(),
  accept: z.boolean(),
  /** the sub-bracket's name as the list will show it; the members' words when not given */
  name: z.string().trim().min(2).max(80).optional(),
  /** the bracket it goes in; the nearest sub-bracket's bracket when not given */
  bracketId: z.string().trim().min(2).max(30).optional(),
});

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "other";

export const decideIndustryProposal = defineAct({
  name: "companies.decideIndustryProposal",
  input: DecideProposalInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const p = await tx.selectFrom("industry_proposals").selectAll().where("id", "=", input.id).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such proposal.", "not-found");
    if (p.state !== "waiting") return did(`That proposal was already ${p.state}.`);
    if (!input.accept) {
      await tx.updateTable("industry_proposals").set({ state: "declined", decided_by: actor.personId, decided_at: new Date(), updated_at: new Date() }).where("id", "=", p.id).execute();
      await emit({ name: "industry.proposal_declined", subjectType: "industry_proposal", subjectId: p.id, data: { words: p.words } });
      return did(`Declined. "${p.words}" stays filed under the nearest sub-bracket.`, { href: "/ops/industries" });
    }
    const nearest = p.nearest_id ? await tx.selectFrom("industries").select(["bracket_id"]).where("id", "=", p.nearest_id).executeTakeFirst() : null;
    const bracket = input.bracketId ?? nearest?.bracket_id;
    if (!bracket || !(await tx.selectFrom("industry_brackets").select("id").where("id", "=", bracket).executeTakeFirst())) throw new Refused("Pick the bracket the new sub-bracket goes in.", "no-bracket", { field: "bracketId" });
    const name = input.name ?? p.words.charAt(0).toUpperCase() + p.words.slice(1);
    if (await tx.selectFrom("industries").select("id").where("bracket_id", "=", bracket).where("name", "ilike", name).executeTakeFirst()) throw new Refused(`${name} is already in that bracket.`, "exists", { field: "name" });
    let id = `${bracket}.${slug(name)}`;
    if (await tx.selectFrom("industries").select("id").where("id", "=", id).executeTakeFirst()) id = `${id}-${p.id.slice(-4)}`;
    const pos = Number((await tx.selectFrom("industries").select((eb) => eb.fn.max("position").as("p")).where("bracket_id", "=", bracket).executeTakeFirst())?.p ?? 0) + 1;
    // the new sub-bracket carries its nearest's codes until an operator says otherwise: a company filed under it keeps what it had
    const codes = p.nearest_id ? await tx.selectFrom("industries").select(["sic", "nace", "naics"]).where("id", "=", p.nearest_id).executeTakeFirst() : null;
    await tx.insertInto("industries").values({ id, bracket_id: bracket, name, position: pos, sic: codes?.sic ?? [], nace: codes?.nace ?? [], naics: codes?.naics ?? [], proposed: true }).execute();
    await tx.updateTable("industry_proposals").set({ state: "accepted", industry_id: id, decided_by: actor.personId, decided_at: new Date(), updated_at: new Date() }).where("id", "=", p.id).execute();
    // the companies that wrote these words move from the nearest sub-bracket to the new one
    const writers = await tx.selectFrom("industry_notes").select(["company_id", "filed_to"]).where("words_key", "=", p.words_key).execute();
    for (const w of writers) {
      if (w.filed_to) await tx.deleteFrom("company_industries").where("company_id", "=", w.company_id).where("industry_id", "=", w.filed_to).where("source", "=", "filed").execute();
      const main = !(await tx.selectFrom("company_industries").select("industry_id").where("company_id", "=", w.company_id).where("main", "=", true).executeTakeFirst());
      const n = Number((await tx.selectFrom("company_industries").select((eb) => eb.fn.countAll<string>().as("n")).where("company_id", "=", w.company_id).executeTakeFirstOrThrow()).n);
      if (n <= MAX_MORE_INDUSTRIES) await tx.insertInto("company_industries").values({ company_id: w.company_id, industry_id: id, main, source: "filed" }).onConflict((oc) => oc.doNothing()).execute();
      await tx.updateTable("industry_notes").set({ filed_to: id }).where("company_id", "=", w.company_id).execute();
    }
    await emit({ name: "industry.proposal_accepted", subjectType: "industry_proposal", subjectId: p.id, data: { id, name, bracket, companies: writers.length } });
    return did(`${name} is on the list now, and the ${writers.length} ${writers.length === 1 ? "company" : "companies"} that wrote it moved to it.`, { href: "/ops/industries" });
  },
});
