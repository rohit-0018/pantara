// agent.keepNotes / agent.correctNote / agent.deleteNote / agent.correctFact / agent.deleteFact: the business memory (Checklist 51).
// Notes are kept from each Studio message by rule (agent/notes.ts); the owner or a manager corrects or deletes any line, a founder fact
// included. A deleted note is never read again; it keeps its row with deleted_at for the audit of what the Studio was told.
import { sql } from "kysely";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { FACT_KINDS } from "../founder";

const NoteIn = z.object({ kind: z.enum(["fact", "preference", "rule", "brand"]), body: z.string().trim().min(3).max(300), said: z.string().trim().max(300) });

export const keepNotes = defineAct({
  name: "agent.keepNotes",
  input: z.object({ notes: z.array(NoteIn).max(5), threadId: z.string().uuid().optional().nullable(), source: z.enum(["conversation", "owner"]).default("conversation") }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    if (input.source === "conversation") {
      const me = await tx.selectFrom("persons").select("studio_memory").where("id", "=", actor.personId).executeTakeFirstOrThrow();
      if (!me.studio_memory) return did("Memory is off, so nothing is kept.", { shows: { kept: 0 } });
    }
    const thread = input.threadId ? await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("company_id", "=", actor.companyId!).executeTakeFirst() : null;
    let kept = 0;
    for (const n of input.notes) {
      const r = await tx.insertInto("business_notes").values({ id: uuidv7(), company_id: actor.companyId!, kind: n.kind, body: n.body, said: n.said || null, source: input.source, thread_id: thread?.id ?? null, person_id: actor.personId })
        .onConflict((oc) => oc.expression(sql`company_id, lower(body)`).where("deleted_at", "is", null).doNothing()).returning("id").executeTakeFirst();
      if (r) kept++;
    }
    return did(kept ? "Kept in the business memory." : "Nothing new to keep.", { shows: { kept } });
  },
});

async function ownNote(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], companyId: string, id: string) {
  const n = await tx.selectFrom("business_notes").select(["id", "body"]).where("id", "=", id).where("company_id", "=", companyId).where("deleted_at", "is", null).forUpdate().executeTakeFirst();
  if (!n) throw new Refused("That line is not in this business's memory.", "not-found");
  return n;
}

export const correctNote = defineAct({
  name: "agent.correctNote",
  input: z.object({ id: z.string().uuid(), body: z.string().trim().min(3, "Say a little more.").max(300), kind: z.enum(["fact", "preference", "rule", "brand"]).optional() }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.poster", { companyId: actor.companyId! });
    const n = await ownNote(tx, actor.companyId!, input.id);
    await tx.updateTable("business_notes").set({ body: input.body, ...(input.kind && { kind: input.kind }), source: "owner", person_id: actor.personId, updated_at: sql`now()` }).where("id", "=", n.id).execute();
    await emit({ name: "memory.corrected", subjectType: "company", subjectId: actor.companyId!, data: { id: n.id, before: n.body, after: input.body } });
    return did("Corrected. Pantara AI reads it this way from now on.", {});
  },
});

export const deleteNote = defineAct({
  name: "agent.deleteNote",
  input: z.object({ id: z.string().uuid() }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.poster", { companyId: actor.companyId! });
    const n = await ownNote(tx, actor.companyId!, input.id);
    await tx.updateTable("business_notes").set({ deleted_at: sql`now()` }).where("id", "=", n.id).execute();
    await emit({ name: "memory.deleted", subjectType: "company", subjectId: actor.companyId!, data: { id: n.id, body: n.body } });
    return did("Deleted from the business memory.", {});
  },
});

const FactKind = z.enum(FACT_KINDS);
export const correctFact = defineAct({
  name: "agent.correctFact",
  input: z.object({ kind: FactKind, value: z.string().trim().min(1).max(120) }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.poster", { companyId: actor.companyId! });
    const was = await tx.selectFrom("business_memory").select("value").where("company_id", "=", actor.companyId!).where("kind", "=", input.kind).forUpdate().executeTakeFirst();
    await tx.insertInto("business_memory").values({ company_id: actor.companyId!, kind: input.kind, value: input.value, said: "Corrected by you", person_id: actor.personId, thread_id: null })
      .onConflict((c) => c.columns(["company_id", "kind"]).doUpdateSet({ value: input.value, said: "Corrected by you", person_id: actor.personId, thread_id: null, updated_at: sql`now()` })).execute();
    await emit({ name: "memory.corrected", subjectType: "company", subjectId: actor.companyId!, data: { kind: input.kind, before: was?.value ?? null, after: input.value } });
    return did("Corrected.", {});
  },
});

export const deleteFact = defineAct({
  name: "agent.deleteFact",
  input: z.object({ kind: FactKind }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.poster", { companyId: actor.companyId! });
    const gone = await tx.deleteFrom("business_memory").where("company_id", "=", actor.companyId!).where("kind", "=", input.kind).returning("value").executeTakeFirst();
    if (!gone) throw new Refused("That line is not in this business's memory.", "not-found");
    await emit({ name: "memory.deleted", subjectType: "company", subjectId: actor.companyId!, data: { kind: input.kind, body: gone.value } });
    return did("Deleted from the business memory.", {});
  },
});
