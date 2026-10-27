import { z } from "zod";
export const SayInput = z.object({ threadId: z.string().uuid().optional().nullable(), message: z.string().trim().min(2, "Say a little more.").max(4000) });
