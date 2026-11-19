// companies.setModelKey / removeModelKey — a company's own model key (Jamie 2026-11-16; 0085): the owner's, like the plan it stands in for
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { encrypt } from "@/core/secret";
import { keyWorks, modelKnown } from "@/core/engine/keys";
import { SetModelKeyInput } from "../schema";
import { z } from "zod";

const PREFIX = { openrouter: "sk-or-", anthropic: "sk-ant-" } as const;
const NAME = { openrouter: "OpenRouter", anthropic: "Anthropic" } as const;

export const setModelKey = defineAct({
  name: "companies.setModelKey",
  input: SetModelKeyInput,
  requires: "company",
  rate: { gate: "companies.setModelKey", subject: (_, a) => a.personId }, // per person: a non-owner's tries never lock the owner out (review 2026-11-17)
  async prepare(input, actor) {
    may(actor, "company.live", null);
    may(actor, "company.plan", null);
    if (!input.key.startsWith(PREFIX[input.provider])) throw new Refused(`An ${NAME[input.provider]} key starts with ${PREFIX[input.provider]}. Copy it again from ${NAME[input.provider]}.`, "bad-key");
    if (!input.model) throw new Refused(`Name the ${NAME[input.provider]} model to use with this key, for example ${input.provider === "anthropic" ? "claude-sonnet-5-5" : "anthropic/claude-sonnet-5.5"}: Pantara's own model names may not be ${NAME[input.provider]}'s.`, "model-needed"); // review 2026-11-17
    const works = await keyWorks(input.provider, input.key).catch(() => "unreachable" as const);
    if (works === "unreachable") throw new Refused(`Pantara could not reach ${NAME[input.provider]} to check that key, so it was not saved. Try again in a minute.`, "provider-unreachable");
    if (works === "no-credit") throw new Refused(`${NAME[input.provider]} says that key has no credit left, so it was not saved. Add credit there, then save it again.`, "key-no-credit");
    if (works !== "ok") throw new Refused(`${NAME[input.provider]} did not accept that key, so it was not saved. Check it is active and has credit.`, "key-refused");
    const known = await modelKnown(input.provider, input.key, input.model).catch(() => "unreachable" as const);
    if (known === "unreachable") throw new Refused(`Pantara could not reach ${NAME[input.provider]} to check the model ${input.model}, so the key was not saved. Try again in a minute.`, "provider-unreachable");
    if (known === "unknown") throw new Refused(`${NAME[input.provider]} has no model named ${input.model}, so the key was not saved. Copy the model's exact id from ${NAME[input.provider]}'s model list.`, "model-unknown", { field: "model" });
    return input;
  },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.plan", null);
    const row = { provider: input.provider, key_enc: encrypt(input.key), hint: input.key.slice(-4), model: input.model!, set_by_person_id: actor.personId, updated_at: new Date() };
    await tx.insertInto("company_model_keys").values({ company_id: actor.companyId!, ...row }).onConflict((oc) => oc.column("company_id").doUpdateSet(row)).execute();
    await emit({ name: "company.model_key_set", subjectType: "company", subjectId: actor.companyId!, data: { provider: input.provider } });
    return did(`Saved. The Studio and Pantara AI now use your ${NAME[input.provider]} key ending ${row.hint}, and take no Pantara credits.`, { href: "/settings#model-key" });
  },
});

export const removeModelKey = defineAct({
  name: "companies.removeModelKey",
  input: z.object({}),
  requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "company.plan", null);
    const gone = await tx.deleteFrom("company_model_keys").where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!gone.numDeletedRows) return did("No key was set.");
    await emit({ name: "company.model_key_removed", subjectType: "company", subjectId: actor.companyId!, data: {} });
    return did("Removed. The Studio and Pantara AI use Pantara's model and credits again.", { href: "/settings#model-key" });
  },
});
