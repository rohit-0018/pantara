// verification.start — SPEC §Account · 11, U4; SCOPE p4 "Identity checks before work, and an investor check for capital bricks"
import { fmtDate } from "@/core/when";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { identityProvider } from "@/core/ports/identity";
import { StartCheckInput, KIND_LABEL } from "../schema";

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
    let q = tx.selectFrom("identity_checks").select(["id", "state", "checked_at"]).where("kind", "=", input.kind).where("state", "in", ["started", "passed"]);
    q = onCompany ? q.where("company_id", "=", companyId) : q.where("person_id", "=", personId);
    const open = await q.executeTakeFirst();
    if (open?.state === "passed") throw new Refused(`${KIND_LABEL[input.kind]} already passed on ${fmtDate(open.checked_at, actor.settings)}.`, "already-passed");
    if (open) throw new Refused(`${KIND_LABEL[input.kind]} is already under review.`, "already-started");

    const provider = identityProvider();
    const started = await provider.start({ kind: input.kind, personId: actor.personId, companyId: actor.companyId, email: actor.email });
    const id = uuidv7();
    await tx.insertInto("identity_checks").values({
      id, person_id: personId, company_id: companyId, kind: input.kind, provider: provider.name,
      provider_ref: started.providerRef, state: "started", notes: input.note || null,
    }).execute();
    await emit({ name: "identity.started", subjectType: onCompany ? "company" : "person", subjectId: onCompany ? companyId! : actor.personId, data: { checkId: id, kind: input.kind, provider: provider.name } });
    const says = started.href ? `Continue with ${provider.name} to finish the ${KIND_LABEL[input.kind].toLowerCase()}.` : `${KIND_LABEL[input.kind]} started. A reviewer looks at it and you will hear by email.`;
    return did(says, { href: started.href ?? "/settings#verification", shows: { checkId: id } });
  },
});
