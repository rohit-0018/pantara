import { z } from "zod";

export const OpenTicketInput = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(10, "Say what happened in a sentence or two.").max(5000),
  faultCode: z.string().regex(/^PT-[A-Z2-9]{6}$/).optional().or(z.literal("")).transform((v) => v || undefined),
});

export const ReplyInput = z.object({
  ticketId: z.string().uuid(),
  body: z.string().trim().min(1).max(5000),
  close: z.boolean().optional(),
});

export const CloseInput = z.object({ ticketId: z.string().uuid() });
