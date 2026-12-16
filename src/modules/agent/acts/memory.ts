// What the Studio remembers about a person (design/31 G5), as Claude's memory does: short facts saved from a conversation (the model's
// memory_save, or the member's "remember that…"), each one seen in Settings → Privacy and forgotten there; the whole of it switched off by
// the person. Kept per person and company. A forgotten fact is never read again; it keeps its row with forgotten_at for the audit of what
// the model was told, and goes with the account.
import { sql } from "kysely";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";

/** Facts kept at once, per person and company; the oldest goes when a new one would pass it. */
export const MEMORY_CAP = 60;

export const remember = defineAct({
  name: "agent.remember",
  input: z.object({ body: z.string().trim().min(3, "Say a little more.").max(300, "Keep it under 300 characters."), threadId: z.string().uuid().optional().nullable() }),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const me = await tx.selectFrom("persons").select("studio_memory").where("id", "=", actor.personId).forUpdate().executeTakeFirstOrThrow(); // one save at a time per person: the cap holds
    if (!me.studio_memory) throw new Refused("Memory is off in your settings, so nothing is kept.", "memory-off");
    const live = tx.selectFrom("agent_memories").where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).where("forgotten_at", "is", null);
    const same = await live.select("id").where(sql<boolean>`lower(body) = lower(${input.body})`).executeTakeFirst();
    if (same) return did("Already remembered.", { shows: { id: same.id } });
    const thread = input.threadId ? await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).executeTakeFirst() : null;
    const id = uuidv7();
    await tx.insertInto("agent_memories").values({ id, person_id: actor.personId, company_id: actor.companyId!, body: input.body, thread_id: thread?.id ?? null }).execute();
    const over = await live.select("id").orderBy("created_at", "desc").orderBy("id", "desc").offset(MEMORY_CAP).execute();
    if (over.length) await tx.updateTable("agent_memories").set({ forgotten_at: sql`now()` }).where("id", "in", over.map((o) => o.id)).execute();
    return did("Remembered.", { shows: { id } });
  },
});

export const forgetMemory = defineAct({
  name: "agent.forgetMemory",
  input: z.object({ id: z.string().uuid().optional(), all: z.boolean().optional() }).refine((i) => i.id || i.all, "Say which to forget."),
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const q = tx.updateTable("agent_memories").set({ forgotten_at: sql`now()` }).where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).where("forgotten_at", "is", null);
    const rows = await (input.all ? q : q.where("id", "=", input.id!)).returning("id").execute();
    // forgetting everything takes the business memory this person's words made too (Checklist 26)
    if (input.all) await tx.deleteFrom("business_memory").where("person_id", "=", actor.personId).where("company_id", "=", actor.companyId!).execute();
    if (!input.all && !rows.length) throw new Refused("That is not one of your memories.", "not-found");
    return did(input.all ? `Forgot everything (${rows.length}).` : "Forgotten.", { href: "/settings?tab=privacy#studio-memory" });
  },
});

export const setMemory = defineAct({
  name: "agent.setMemory",
  input: z.object({ on: z.preprocess((v) => v === true || v === "on" || v === "true", z.boolean()) }),
  requires: "session",
  async run({ input, actor, tx }) {
    may(actor, "person.self", null);
    await tx.updateTable("persons").set({ studio_memory: input.on }).where("id", "=", actor.personId).execute();
    return did(input.on ? "The Studio remembers what you tell it again." : "Memory is off: the Studio neither reads nor saves memories now.", {});
  },
});
