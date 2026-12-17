// outcomes.setAccountsConsent — the owner's yes or no to putting the business's own accounts (sales, profit) into the outcomes library,
// anonymised (Checklist Part 5 item 60: "only go in if the owner says yes"). A no takes them out of every outcome already kept, at once;
// the next rollup rebuilds the library without them. Cost, time and checks of finished work go in either way, without names.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";

export const AccountsConsentInput = z.object({ accounts: z.boolean() });

export const setAccountsConsent = defineAct({
  name: "outcomes.setAccountsConsent",
  input: AccountsConsentInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.share", null);
    const co = actor.companyId!;
    const was = await tx.selectFrom("outcome_consents").select("accounts").where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!!was?.accounts === input.accounts) return did(input.accounts ? "Your accounts already go into the outcomes library, without your name." : "Your accounts already stay out of the outcomes library.", { shows: { accounts: input.accounts } });
    await tx.insertInto("outcome_consents").values({ company_id: co, accounts: input.accounts, decided_by: actor.personId, decided_at: new Date() })
      .onConflict((oc) => oc.column("company_id").doUpdateSet({ accounts: input.accounts, decided_by: actor.personId, decided_at: new Date() })).execute();
    if (!input.accounts) await tx.updateTable("outcomes").set({ accounts: null, updated_at: new Date() }).where("company_id", "=", co).where("accounts", "is not", null).execute();
    await emit({ name: "outcomes.accounts_consent_set", subjectType: "company", subjectId: co, data: { accounts: input.accounts } });
    return did(input.accounts
      ? "Yes: your sales and profit go into the outcomes library from your next finished job, without your name, and only in figures of three businesses or more."
      : "No: your sales and profit are out of the outcomes library, including what was already there.", { shows: { accounts: input.accounts } });
  },
});
