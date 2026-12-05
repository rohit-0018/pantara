// A Studio mail: plain text, at most ten checked addresses (client chat 2026-12-02: Notion-style integrations).
import { z } from "zod";

export const MAX_TO = 10;
const ADDRESS = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/;

/** "a@x.com, b@y.org" or a list: each trimmed, lower-cased, checked, at most ten. */
export const Recipients = z.preprocess(
  (v) => (typeof v === "string" ? v.split(/[,;\s]+/) : v),
  z.array(z.string().trim().toLowerCase().max(254)).transform((xs) => [...new Set(xs.filter(Boolean))])
    .refine((xs) => xs.length > 0, "Add who it goes to.")
    .refine((xs) => xs.length <= MAX_TO, `At most ${MAX_TO} addresses.`)
    .refine((xs) => xs.every((x) => ADDRESS.test(x)), "One of the addresses is not an email address."),
);

export const MailDraft = z.object({
  to: Recipients,
  subject: z.string().trim().min(1, "Add a subject.").max(200).refine((s) => !/[\r\n]/.test(s), "The subject is one line."),
  body: z.string().trim().min(1, "Write the message.").max(20_000),
});
export type MailDraft = z.infer<typeof MailDraft>;

export const DriveAs = z.enum(["doc", "sheet", "slides", "file"]);
export type DriveAs = z.infer<typeof DriveAs>;
export const DriveId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
