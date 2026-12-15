// The business memory (Checklist 26): the founder's own words on where, money, time and how hands-off, kept per company as they are said in
// the Studio. Run by the Studio on each message that holds one, never by the model; a later saying replaces the earlier one. With the
// person's Studio memory off nothing is kept (design/31 G5): the words still count in the conversation they were said in.
import { sql } from "kysely";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { FACT_KINDS } from "../founder";

const Fact = z.object({ value: z.string().trim().min(1).max(120), said: z.string().trim().min(1).max(220) });

export const noteFounder = defineAct({
  name: "agent.noteFounder",
  input: z.object({ facts: z.object(Object.fromEntries(FACT_KINDS.map((k) => [k, Fact.optional()])) as Record<(typeof FACT_KINDS)[number], z.ZodOptional<typeof Fact>>), threadId: z.string().uuid().optional().nullable() }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const me = await tx.selectFrom("persons").select("studio_memory").where("id", "=", actor.personId).executeTakeFirstOrThrow();
    if (!me.studio_memory) return did("Memory is off, so nothing is kept.", { shows: { kept: [] } });
    const thread = input.threadId ? await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).executeTakeFirst() : null;
    const kept: string[] = [];
    for (const kind of FACT_KINDS) {
      const f = input.facts[kind];
      if (!f) continue;
      await tx.insertInto("business_memory").values({ company_id: actor.companyId!, kind, value: f.value, said: f.said, person_id: actor.personId, thread_id: thread?.id ?? null })
        .onConflict((c) => c.columns(["company_id", "kind"]).doUpdateSet({ value: f.value, said: f.said, person_id: actor.personId, thread_id: thread?.id ?? null, updated_at: sql`now()` })).execute();
      kept.push(kind);
    }
    return did(kept.length ? "Kept in the business memory." : "Nothing to keep.", { shows: { kept } });
  },
});
