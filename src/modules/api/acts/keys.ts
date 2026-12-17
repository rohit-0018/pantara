// api.createKey / api.revokeKey — keys that let another AI tool send work to Pantara for the company (Checklist Part 5 item 75). Only an
// owner makes or revokes one. A key is shown once, when it is made, and kept only as its hash; it acts as the owner who made it. The owner
// says whether work it sends goes on the Market at once, or waits as a draft for them to post (the safer default).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { newApiKey } from "@/core/api-keys";

/** Live keys a company may hold at once. */
export const MAX_KEYS = 10;
export const CreateKeyInput = z.object({ name: z.string().trim().min(1, "Name the tool the key is for.").max(80), mayPost: z.boolean().default(false) });
export const RevokeKeyInput = z.object({ keyId: z.string().uuid() });

export const createKey = defineAct({
  name: "api.createKey",
  input: CreateKeyInput,
  requires: "company",
  rate: { gate: "api.keys", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.api", null);
    const live = await tx.selectFrom("api_keys").select("id").where("company_id", "=", actor.companyId!).where("revoked_at", "is", null).forUpdate().execute();
    if (live.length >= MAX_KEYS) throw new Refused(`A company holds at most ${MAX_KEYS} keys at once. Revoke one you no longer use first.`, "too-many");
    const k = newApiKey(), id = uuidv7();
    await tx.insertInto("api_keys").values({ id, company_id: actor.companyId!, person_id: actor.personId, name: input.name, prefix: k.prefix, hash: k.hash, may_post: input.mayPost }).execute();
    await emit({ name: "api.key_created", subjectType: "company", subjectId: actor.companyId!, data: { keyId: id, name: input.name, mayPost: input.mayPost } });
    return did(`Key made for ${input.name}. Copy it now: it is shown only this once. ${input.mayPost ? "Work it sends goes on the Market at once." : "Work it sends waits as a draft for you to post."}`, { shows: { keyId: id, token: k.key, prefix: k.prefix } });
  },
});

export const revokeKey = defineAct({
  name: "api.revokeKey",
  input: RevokeKeyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.api", null);
    const k = await tx.updateTable("api_keys").set({ revoked_at: new Date(), revoked_by: actor.personId }).where("id", "=", input.keyId).where("company_id", "=", actor.companyId!).where("revoked_at", "is", null).returning(["id", "name"]).executeTakeFirst();
    if (!k) throw new Refused("No such key, or it is revoked already.", "not-found");
    await emit({ name: "api.key_revoked", subjectType: "company", subjectId: actor.companyId!, data: { keyId: k.id } });
    return did(`The key for ${k.name} is revoked: it no longer works. Work it sent stays as it is.`, {});
  },
});
