import { z } from "zod";
export const AskInput = z.object({ threadId: z.string().uuid().optional().nullable(), question: z.string().trim().min(3).max(2000), screen: z.string().trim().regex(/^\/[A-Za-z0-9\/\-_.?=&%]*$/).max(200).optional().nullable() });
export const ThreadIdInput = z.object({ threadId: z.string().uuid() });
