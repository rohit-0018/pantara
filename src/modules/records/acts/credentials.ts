// records.makeCredential / revokeCredential — SPEC §A company record · 8, U4 (checkable by somebody with no account)
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { uuidv7, token } from "@/core/ids";
import { env } from "@/core/env";
import { MakeCredentialInput, CredentialIdInput } from "../schema";

export const makeCredential = defineAct({
  name: "records.makeCredential",
  input: MakeCredentialInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const id = uuidv7();
    const t = token(18);
    const expires = input.expiresInDays ? new Date(Date.now() + input.expiresInDays * 86400_000) : null;
    await tx.insertInto("credentials").values({ id, company_id: actor.companyId!, token: t, fields: JSON.stringify(input.fields), expires_at: expires }).execute();
    await emit({ name: "credential.made", subjectType: "company", subjectId: actor.companyId!, data: { credentialId: id, fields: input.fields } });
    return did(`Credential link: ${env().APP_URL}/c/${t}. Anyone can open it and check it against the record, no account needed.`, { href: "/settings#record", shows: { credentialId: id, token: t, href: `/c/${t}` } });
  },
});

export const revokeCredential = defineAct({
  name: "records.revokeCredential",
  input: CredentialIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const c = await tx.selectFrom("credentials").select("revoked_at").where("id", "=", input.credentialId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("No such credential of yours.", "not-found");
    if (c.revoked_at) throw new Refused("That credential is already revoked.", "already-revoked");
    await tx.updateTable("credentials").set({ revoked_at: new Date() }).where("id", "=", input.credentialId).execute();
    await emit({ name: "credential.revoked", subjectType: "company", subjectId: actor.companyId!, data: { credentialId: input.credentialId } });
    return did("Revoked. The link now says so.", { href: "/settings#record" });
  },
});
