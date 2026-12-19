// api.sendWork — a piece of work another AI tool sends to Pantara with a company's key (Checklist Part 5 item 75). It is kept as a job draft
// of the company, marked as sent by the tool, and remembered against the key so the tool can fetch it later. Whether it then goes on the
// Market at once is the key's own setting: the route posts the draft with jobs.post when the owner allowed that, else the owner posts it
// from Post a job. Either way every rule of posting holds: the same checks, caps and payment rules as a job the owner posts by hand.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES, toMinor, MAX_PRICE_MINOR } from "@/core/money";

const Day = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "deadline: a date like 2027-01-31.");
export const SendWorkInput = z.object({
  title: z.string().trim().min(3, "title: at least 3 characters.").max(160),
  description: z.string().trim().max(8000).default(""),
  fieldId: z.string().trim().toUpperCase().pipe(z.string().min(2).max(8)),
  jobTypeCode: z.string().trim().max(40).optional(),
  /** the price in whole units as written, "500" or "500.00" */ price: z.union([z.string().trim().max(20), z.number().positive()]).transform((v) => String(v)),
  currency: z.enum(CURRENCIES),
  deadline: Day.optional(),
  criteria: z.array(z.string().trim().min(1).max(300)).min(1, "criteria: say what done means, at least one line.").max(20),
  /** the key the request came with: set by the server from the request's key, never by the caller */ __keyId: z.string().uuid(),
});
export type SendWork = z.infer<typeof SendWorkInput>;
export type SendShows = { workId: string; draftId: string; mayPost: boolean; priceMinor: string };

export const sendWork = defineAct({
  name: "api.sendWork",
  input: SendWorkInput,
  requires: "company",
  rate: { gate: "api.send", subject: (i) => i.__keyId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const key = await tx.selectFrom("api_keys").select(["id", "name", "may_post"]).where("id", "=", input.__keyId).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).where("revoked_at", "is", null).executeTakeFirst();
    if (!key) throw new Refused("That key is revoked or not this company's.", "no-key");
    const minor = toMinor(input.price);
    if (minor === null || minor <= 0n) throw new Refused("price: write a number more than zero with up to two decimals, like 500 or 500.50.", "input", { field: "price" });
    if (minor > MAX_PRICE_MINOR) throw new Refused("price: at most 10,000,000.", "input", { field: "price" });
    const field = await tx.selectFrom("fields").select(["id", "open", "retired_to"]).where("id", "=", input.fieldId).executeTakeFirst();
    if (!field || !field.open || (field.retired_to && field.retired_to !== "capital")) throw new Refused(`fieldId: "${input.fieldId}" is not a field open for posting. GET /api/v1/fields lists them.`, "bad-field", { field: "fieldId" });
    if (input.deadline && new Date(`${input.deadline}T23:59:59Z`).getTime() <= Date.now()) throw new Refused("deadline: it must be in the future.", "input", { field: "deadline" });
    const draftId = uuidv7(), workId = uuidv7();
    const body = { title: input.title, description: input.description, fieldId: input.fieldId, jobTypeCode: input.jobTypeCode ?? "", price: input.price, currency: input.currency, deadline: input.deadline ?? null, criteria: input.criteria.map((text) => ({ text })), visibility: "public", sentBy: key.name };
    await tx.insertInto("job_drafts").values({ id: draftId, company_id: actor.companyId!, person_id: actor.personId, body: JSON.stringify(body) }).execute();
    await tx.insertInto("api_work").values({ id: workId, key_id: key.id, company_id: actor.companyId!, draft_id: draftId, title: input.title }).execute();
    await emit({ name: "api.work_received", subjectType: "company", subjectId: actor.companyId!, data: { workId, keyId: key.id, draftId, title: input.title } });
    return did(key.may_post ? "Received. It goes on the Market now." : `Received and kept as a draft for the owner to post: ${input.title}.`, { href: `/jobs/new?draft=${draftId}`, shows: { workId, draftId, mayPost: key.may_post, priceMinor: minor.toString() } satisfies SendShows });
  },
});
