// Claims and vouches (Checklist 84-88; design/56). A claim is one line on a work card, a social card or a company page; a vouch confirms
// one claim (a confirmation) or praises a member in a field (a recommendation).
import { z } from "zod";
import { CLAIM_KINDS } from "@/core/claims";

/** How many years back a claim's or a vouch's year may reach. */
export const VOUCH_YEARS = 60;
const thisYear = () => new Date().getFullYear();
const year = z.preprocess((v) => (v === "" || v === null ? undefined : v), z.coerce.number().int().min(1950).max(2100).optional());
const opt = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());

export const AddClaimInput = z.object({
  /** on the person's own card, or on the company page (owner or manager) */
  on: z.enum(["me", "company"]).default("me"),
  card: z.enum(["work", "social", "company"]).default("work"),
  kind: z.enum(CLAIM_KINDS).default("other"),
  line: z.string().trim().min(3, "Write the line, three characters or more.").max(200, "Keep it to one line, under 200 characters."),
  orgName: opt(120),
  orgDomain: z.preprocess((v) => (typeof v === "string" ? v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "") || undefined : v),
    z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Write the company's web address, like acme.com.").optional()),
  fromYear: year, toYear: year,
  /** imported lines (LinkedIn, a CV, a website) arrive as "Said by them" like any other (item 85) */
  importedFrom: z.enum(["linkedin", "cv", "website", "other"]).optional(),
}).refine((c) => !c.fromYear || !c.toYear || c.toYear >= c.fromYear, { message: "The end year comes after the start year.", path: ["toYear"] })
  .refine((c) => !c.toYear || c.toYear <= thisYear(), { message: "The end year cannot be in the future; leave it empty if it is still true.", path: ["toYear"] });

export const ClaimIdInput = z.object({ claimId: z.string().uuid() });
export const ProveClaimInput = z.object({ claimId: z.string().uuid(), jobId: z.string().uuid() });
export const CheckClaimInput = z.object({ claimId: z.string().uuid(), found: z.coerce.boolean(), by: z.enum(["register", "raise"]).default("register"), ref: z.string().trim().min(2, "Say which register and the entry, so anyone can look it up.").max(200) });
export const ReportClaimInput = z.object({ claimId: z.string().uuid(), reason: z.string().trim().min(10, "Say what is false, in a sentence or two.").max(2000) });

const howKnown = z.string().trim().min(3, "Say how you know it: for example, \"I was their manager at Acme\".").max(300);
export const ConfirmClaimInput = z.object({ claimId: z.string().uuid(), howKnown });
export const RecommendInput = z.object({ toCompanyId: z.string().uuid(), toPersonId: z.preprocess((v) => (v === "" ? undefined : v), z.string().uuid().optional()), fieldId: z.string().trim().min(2).max(8),
  body: z.string().trim().min(10, "Say what makes them good, in a sentence or two.").max(600) });
export const VouchIdInput = z.object({ vouchId: z.string().uuid() });
export const AskInput = z.object({ claimId: z.string().uuid(), toPersonId: z.string().uuid(), note: opt(300) });
export const AnswerAskInput = z.object({ askId: z.string().uuid(), answer: z.enum(["confirm", "correct", "decline"]), howKnown: opt(300), correction: opt(200) })
  .refine((a) => a.answer === "decline" || (a.howKnown?.length ?? 0) >= 3, { message: "Say how you know it.", path: ["howKnown"] })
  .refine((a) => a.answer !== "correct" || (a.correction?.length ?? 0) >= 3, { message: "Write the line as it should read.", path: ["correction"] });
export const AskIdInput = z.object({ askId: z.string().uuid() });
