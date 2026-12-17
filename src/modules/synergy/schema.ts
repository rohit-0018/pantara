import { z } from "zod";

const opt = (max: number) => z.string().trim().max(max).optional().transform((s) => s || undefined);
const handle = z.string().trim().max(80).transform((v) => v.replace(/^.*\/record\//i, "").replace(/^@+/, "").replace(/[/?#].*$/, "").trim().toLowerCase());

/** Add someone (Checklist 93.1): on Pantara by their company (a tap on a profile, a QR code, or their @handle), else by name with an email
 *  (which sends an invite) or a link. A "met at" note is the member's own. */
export const AddSomeoneInput = z.object({
  companyId: z.string().uuid().optional(),
  handle: handle.optional().transform((s) => s || undefined),
  personId: z.string().uuid().optional(),
  name: opt(120),
  email: z.string().trim().toLowerCase().max(254).email("That email does not look right.").optional().or(z.literal("").transform(() => undefined)),
  link: z.string().trim().max(300).url("Paste the whole address, starting with https://").refine((u) => /^https?:\/\//.test(u), "Paste the whole address, starting with https://").optional().or(z.literal("").transform(() => undefined)),
  metAt: opt(200),
});
export const RemoveAddedInput = z.object({ id: z.string().uuid() });
export const MarkLinkInput = z.object({ linkId: z.string().uuid(), verdict: z.enum(["useful", "not_useful"]) });
export const RevealLinkInput = z.object({ linkId: z.string().uuid() });
export const IntroduceInput = z.object({ linkId: z.string().uuid(), note: opt(500) });

const id = z.string().trim().regex(/^[a-z][a-z0-9.-]{1,60}$/, "Use an industry's id, such as hospitality.cafes or farming.");
const weight = z.coerce.number().min(0, "From 0 to 10.").max(10, "From 0 to 10.");
export const SetFactorInput = z.object({ key: z.string().trim().regex(/^[a-z][a-z_]{1,40}$/), weight: z.coerce.number().min(0, "From 0 to 100.").max(100, "From 0 to 100.") });
export const SetSupplyInput = z.object({ seller: id, buyer: id, weight, why: z.string().trim().max(160).default("") });
export const SetComplementInput = z.object({ a: id, b: id, weight, why: z.string().trim().max(160).default("") });
export const SetNeedInput = z.object({ industry: id, fieldId: z.string().trim().regex(/^[A-Z]{2}$/, "A field's two-letter id, such as FE."), weight });
