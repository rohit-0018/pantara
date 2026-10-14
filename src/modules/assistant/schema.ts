import { z } from "zod";
export const AskInput = z.object({ threadId: z.string().uuid().optional().nullable(), question: z.string().trim().min(3).max(2000) });
export const ThreadIdInput = z.object({ threadId: z.string().uuid() });
