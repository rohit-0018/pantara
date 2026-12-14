// verification.recordResult — SPEC §Account · U4 "a dated row naming who checked it, not a true-or-false flag"; an investor or raiser check
// passes only on the Capital Tab document's rules (0090, verification/capital.ts)
import { fmtDate } from "@/core/when";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notify, notifyCompany } from "@/core/notify";
import { sql } from "kysely";
import { RecordResultInput, KIND_LABEL } from "../schema";
import { investorProofProblem, raiserProblem, lapsesAt, regionOf, BASIS_LABEL, type InvestorBasis, type Region } from "../capital";

/** A `date` column as YYYY-MM-DD: node-postgres reads a date as local midnight, so its local parts are the day (never toISOString, which
 *  moves it a day back east of UTC). */
const fmtIso = (d: Date | string) => (typeof d === "string" ? d.slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);

export const recordResult = defineAct({
  name: "verification.recordResult",
  input: RecordResultInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const row = await tx.selectFrom("identity_checks").selectAll().where("id", "=", input.checkId).forUpdate().executeTakeFirst();
    if (!row) throw new Refused("No such check.", "not-found");
    if (row.state !== "started") throw new Refused(`That check was already ${row.state} on ${fmtDate(row.checked_at, actor.settings)} by ${row.checked_by}.`, "already-decided");
    // Checklist 17: a person at Pantara steps in only when Stripe cannot decide
    if (row.provider === "stripe" && !row.needs_review) throw new Refused("Stripe is still checking this one. A person at Pantara steps in only when Stripe cannot decide.", "with-stripe");
    const now = new Date();
    // an investor or raiser check passes only on what the Capital Tab document asks; the reviewer confirms or corrects what the member said (0090)
    let capital: { region: Region | null; country: string | null; basis: string | null; statement_at: string | null; min_investment_minor: bigint | null; min_investment_currency: string | null; expires_at: Date | null } | null = null;
    if (input.result === "passed" && (row.kind === "investor" || row.kind === "raiser")) {
      const companyId = row.company_id!;
      const co = await tx.selectFrom("companies").select("kind").where("id", "=", companyId).executeTakeFirstOrThrow();
      const solo = co.kind === "individual";
      // the founder's identity, or for an investor their own: someone on the account passed the person check
      const founder = await tx.selectFrom("identity_checks as p").select("p.id").where("p.kind", "=", "person").where("p.state", "=", "passed")
        .where(sql<boolean>`p.person_id in (select m.person_id from memberships m where m.company_id = ${companyId} and m.removed_at is null)`).executeTakeFirst();
      const country = input.country ?? row.country ?? null;
      if (row.kind === "raiser") {
        const entity = await tx.selectFrom("identity_checks").select("id").where("kind", "=", "entity").where("state", "=", "passed").where("company_id", "=", companyId).executeTakeFirst();
        const docs = await tx.selectFrom("check_documents").select(sql<number>`count(*)::int`.as("n")).where("check_id", "=", row.id).executeTakeFirstOrThrow();
        const why = raiserProblem({ solo, entityPassed: !!entity, founderPassed: !!founder, documents: docs.n, country, documentsChecked: !!input.documentsChecked });
        if (why) throw new Refused(why, "raiser-not-ready");
        capital = { region: null, country, basis: "raiser", statement_at: null, min_investment_minor: null, min_investment_currency: null, expires_at: null };
      } else {
        if (!founder) throw new Refused("Someone on the account must pass the identity check first: an investor's identity is checked before their status.", "investor-not-ready");
        const region = (input.region ?? row.region ?? (country ? regionOf(country) : null)) as Region | null;
        const statementAt = input.statementAt ?? (row.statement_at ? fmtIso(row.statement_at) : null);
        const minMinor = input.minInvestmentUsd ? BigInt(input.minInvestmentUsd) * 100n : row.min_investment_minor != null ? BigInt(row.min_investment_minor) : null;
        const proof = {
          region, country, basis: (input.basis ?? row.basis ?? null) as InvestorBasis | null, statementAt: statementAt ? new Date(`${statementAt}T00:00:00Z`) : null,
          minInvestmentMinor: minMinor, minInvestmentCurrency: input.minInvestmentUsd ? "USD" : row.min_investment_currency,
        };
        const why = investorProofProblem(proof, solo, now);
        if (why) throw new Refused(why, "investor-not-ready");
        capital = { region, country, basis: proof.basis, statement_at: statementAt, min_investment_minor: minMinor, min_investment_currency: proof.minInvestmentCurrency, expires_at: lapsesAt(proof) };
      }
    }
    if (input.result === "passed" && row.kind === "raise_closed") {
      const docs = await tx.selectFrom("check_documents").select(sql<number>`count(*)::int`.as("n")).where("check_id", "=", row.id).executeTakeFirstOrThrow();
      if (docs.n === 0) throw new Refused("No proof is attached: a closed raise is shown by its filing (a Form D, an SH01).", "no-proof");
    }
    await tx.updateTable("identity_checks").set({ state: input.result, checked_by: actor.personId, checked_at: now, notes: input.notes || row.notes, ...(capital ?? {}) }).where("id", "=", row.id).execute();
    // a renewal replaces the check it renews: the older pass of the same kind lapses now, so only one counts and only one is reminded
    if (capital && row.company_id) await tx.updateTable("identity_checks").set({ state: "expired" }).where("kind", "=", row.kind).where("company_id", "=", row.company_id)
      .where("state", "=", "passed").where("id", "<>", row.id).execute();
    // the operator's own remarks stay in the audit trail; only the reason written for the member is kept on the check (26 N-11)
    await audit(tx, actor, "verification.recordResult", row.company_id ? "company" : "person", row.company_id ?? row.person_id!, input.internal || input.notes || null, { checkId: row.id, kind: row.kind, result: input.result });
    const ev = await emit({ name: input.result === "passed" ? "identity.passed" : "identity.failed", subjectType: row.company_id ? "company" : "person", subjectId: row.company_id ?? row.person_id!, data: { checkId: row.id, kind: row.kind } });

    const label = KIND_LABEL[row.kind as keyof typeof KIND_LABEL];
    // the notice and its mail carry a fixed sentence, never what an operator typed: the reason is read on the Settings page, signed in (26 N-11)
    const n = {
      category: "security" as const, kind: `identity.${input.result}`,
      title: input.result === "passed" ? `${label} passed` : `${label} did not pass`,
      body: input.result === "passed" ? (capital?.expires_at ? `It is recorded with the date and who checked it. It rests on a ${capital.basis ? BASIS_LABEL[capital.basis as InvestorBasis] : "statement"} and lapses on ${fmtDate(capital.expires_at, actor.settings)}, 12 months after it was signed: you will be told a month before.` : "It is recorded with the date and who checked it.") : "The reason is on your Settings page, under Verification. Start another check from there, or reach support from Help.",
      href: "/settings#verification", eventId: ev.id,
    };
    if (row.company_id) await notifyCompany(tx, row.company_id, n);
    else await notify(tx, { ...n, personId: row.person_id! });
    return did(`Recorded as ${input.result}.`, { href: "/ops/checks" });
  },
});
