// verification.start — SPEC §Account · 11, U4; SCOPE p4 "Identity checks before work, and an investor check for capital bricks"; the raiser
// check and the investor's proof by region (0090, Pantara-Capital-Tab.pdf "Who can enter")
import { fmtDate } from "@/core/when";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { identityProvider } from "@/core/ports/identity";
import { StartCheckInput, KIND_LABEL } from "../schema";
import { BASES_OF, LAPSE_NOTICE_DAYS, regionOf } from "../capital";

export const startCheck = defineAct({
  name: "verification.start",
  input: StartCheckInput,
  requires: "verified",
  rate: { gate: "verification.start" },
  async run({ input, actor, tx, emit }) {
    const onCompany = input.kind !== "person";
    if (onCompany) {
      may(actor, "company.act", null);
      may(actor, "company.live", null); // 24 A-1
      may(actor, "company.record", null);
    } else {
      may(actor, "person.self", null);
    }
    const personId = onCompany ? null : actor.personId;
    const companyId = onCompany ? actor.companyId : null;
    const capital = input.kind === "investor" || input.kind === "raiser";
    // a raise sells shares in a company: an individual's account invests, it does not raise (Capital Tab "Raisers: company verification")
    if (input.kind === "raise_closed" && !(await tx.selectFrom("identity_checks").select("id").where("kind", "=", "raiser").where("state", "=", "passed").where("company_id", "=", actor.companyId!).executeTakeFirst()))
      throw new Refused("Pass the raiser check first: the badge is for an accepted raiser who closed a raise.", "not-a-raiser");
    if ((input.kind === "raiser" || input.kind === "raise_closed") && actor.companyKind === "individual") throw new Refused("A raise sells shares in a company: an individual's account cannot raise. Raise from the company's account.", "solo-raiser");
    const region = input.region ?? (input.country ? regionOf(input.country) ?? undefined : undefined);
    if (capital && input.country && input.kind === "investor" && !regionOf(input.country)) throw new Refused(`Pantara has investor rules for the UK, the US and the EU only; ${input.country} is not one of them yet.`, "region");
    if (input.kind === "investor" && region && input.basis && !BASES_OF[region].includes(input.basis)) throw new Refused(`That proof is not a ${region} route.`, "basis");
    if (!capital && (input.region || input.country || input.basis || input.statementAt || input.minInvestmentUsd)) throw new Refused("Only an investor or raiser check says a region or a proof.", "not-capital");

    let q = tx.selectFrom("identity_checks").select(["id", "state", "checked_at", "expires_at"]).where("kind", "=", input.kind).where("state", "in", ["started", "passed"]);
    q = onCompany ? q.where("company_id", "=", companyId) : q.where("person_id", "=", personId);
    const open = await q.orderBy("created_at", "desc").executeTakeFirst();
    // a passed check that lapses within the notice period may be renewed: the new one waits for review while the old one still counts
    const renewing = open?.state === "passed" && !!open.expires_at && open.expires_at.getTime() - Date.now() <= LAPSE_NOTICE_DAYS * 24 * 60 * 60 * 1000;
    if (open?.state === "passed" && !renewing) throw new Refused(`${KIND_LABEL[input.kind]} already passed on ${fmtDate(open.checked_at, actor.settings)}.`, "already-passed");
    if (open?.state === "started") throw new Refused(`${KIND_LABEL[input.kind]} is already under review.`, "already-started");

    const provider = identityProvider(input.kind);
    const started = await provider.start({ kind: input.kind, personId: actor.personId, companyId: actor.companyId, email: actor.email, region: input.kind === "investor" ? region ?? null : null });
    const id = uuidv7();
    await tx.insertInto("identity_checks").values({
      id, person_id: personId, company_id: companyId, kind: input.kind, provider: provider.name,
      provider_ref: started.providerRef, state: "started", notes: input.note || null,
      ...(capital ? {
        region: input.kind === "investor" ? region ?? null : null, country: input.country ?? null, basis: input.kind === "raiser" ? "raiser" : input.basis ?? null,
        statement_at: input.statementAt ?? null,
        min_investment_minor: input.minInvestmentUsd ? BigInt(input.minInvestmentUsd) * 100n : null, min_investment_currency: input.minInvestmentUsd ? "USD" : null,
      } : {}),
    }).execute();
    await emit({ name: "identity.started", subjectType: onCompany ? "company" : "person", subjectId: onCompany ? companyId! : actor.personId, data: { checkId: id, kind: input.kind, provider: provider.name, ...(renewing ? { renews: open!.id } : {}) } });
    const says = started.href ? (provider.name === "stripe" ? "Continue to Stripe to photograph your ID and take a selfie; the result comes back here." : `Continue with ${provider.name} to finish the ${KIND_LABEL[input.kind].toLowerCase()}.`) : `${KIND_LABEL[input.kind]} started. A reviewer looks at it and you will hear by email.`;
    return did(says, { href: started.href ?? "/settings#verification", shows: { checkId: id } });
  },
});
