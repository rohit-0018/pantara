import { z } from "zod";
import { price, futureDate, PaymentTerms } from "@/modules/jobs/schema";
import { CURRENCIES } from "@/core/money";
export const OpenInput = z.object({ toCompanyId: z.string().uuid(), body: z.string().trim().min(1).max(4000) });
export const SendInput = z.object({ conversationId: z.string().uuid(), body: z.string().trim().max(4000).default("") });
export const ConversationIdInput = z.object({ conversationId: z.string().uuid() });
export const MessageIdInput = z.object({ messageId: z.string().uuid() });
export const MuteInput = z.object({ conversationId: z.string().uuid(), on: z.boolean() });
export const ReportConversationInput = z.object({ conversationId: z.string().uuid(), reason: z.string().trim().min(3).max(1000) });
export const RespondRequestInput = z.object({ requestId: z.string().uuid(), decision: z.enum(["accept", "decline"]) });
export const ToJobInput = z.object({ conversationId: z.string().uuid(), title: z.string().trim().min(3).max(160), description: z.string().trim().max(6000).optional(), fieldId: z.string().trim().min(2).max(8), price, currency: z.enum(CURRENCIES).default("GBP"), deadline: futureDate.optional().nullable(), /* more than zero, within bounds (25 I-4, I-8) */ criteria: z.array(z.string().trim().min(1).max(300)).min(1, "Say what 'done' means: at least one criterion.").max(20), paymentTerms: PaymentTerms.default({}) });

/** When a call is asked for: a time to come, within a year (a later one is a typo more often than a plan). */
const callTime = z.coerce.date({ errorMap: () => ({ message: "That is not a date and time. Pick one from the calendar." }) })
  .refine((d) => d.getTime() > Date.now(), "Pick a time that has not passed yet.").refine((d) => d.getTime() <= Date.now() + 366 * 86400_000, "Pick a time within a year.");
/** Where the two meet: any https address they write (Pantara runs no call itself). */
const callLink = z.string().trim().max(500).refine((v) => !v || /^https:\/\/[^\s]+$/i.test(v), "The link must be a full address starting https://.") /* a full sentence, so act.ts adds no field name (W3 QA2) */.optional().transform((v) => v || undefined);
const callNote = z.string().trim().max(1000).optional().transform((v) => v || undefined);
export const BookCallInput = z.object({ conversationId: z.string().uuid(), startsAt: callTime, note: callNote, link: callLink });
export const AnswerCallInput = z.object({ callId: z.string().uuid(), decision: z.enum(["accept", "decline"]), /** declining, another time to suggest */ startsAt: callTime.optional(), note: callNote });
export const CallIdInput = z.object({ callId: z.string().uuid() });
export const CALL_STATE: Record<string, string> = { proposed: "Proposed", accepted: "Accepted", declined: "Declined", cancelled: "Cancelled" };

/** The lines the platform writes into a thread on a company's behalf (a job cut from it, an introduction accepted): never "the terms agreed" (24 T-8). */
export const cutNotice = (code: string) => `Posted as job ${code} and offered to you directly: /jobs/${code}`;
export const isSystemNote = (body: string) => /^Posted as job J-[A-Z0-9]+ and offered to you directly: \/jobs\/J-[A-Z0-9]+$/.test(body.trim()) || /^Introduction accepted(\.|: )/.test(body);
/** The job code a cut notice names, or null for any other line: the thread shows that line as the job it made, not as a message. */
export const cutCodeOf = (body: string) => /^Posted as job (J-[A-Z0-9]+) and offered to you directly: \/jobs\/\1$/.exec(body.trim())?.[1] ?? null;
