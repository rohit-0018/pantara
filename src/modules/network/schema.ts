import { z } from "zod";
import { untilDate } from "@/modules/jobs/schema";
export const AskIntroductionInput = z.object({ viaCompanyId: z.string().uuid(), toCompanyId: z.string().uuid(), body: z.string().trim().min(3).max(1000) });
export const AvailabilityInput = z.object({ available: z.boolean(), note: z.string().trim().max(300).optional(), fields: z.array(z.string().max(8)).max(12).optional(), until: untilDate("The until date").optional().nullable() }); // 25 I-8

/** A handle as typed: a leading @ and a pasted record address are dropped, case does not matter (25 T-12). */
export const handleOf = (v: string) => v.trim().replace(/^.*\/record\//i, "").replace(/^@+/, "").replace(/[/?#].*$/, "").trim().toLowerCase();
/** A network scan takes nothing: it reads the company's own fields, work and reach. */
export const ScanInput = z.object({}).strict();
/** The weekly scan on or off; a form's checkbox reads "on". */
export const WatchScansInput = z.object({ on: z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean()) });
