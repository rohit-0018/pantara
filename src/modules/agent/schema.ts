import { z } from "zod";
export const SayInput = z.object({ threadId: z.string().uuid().optional().nullable(), message: z.string().trim().min(2, "Say a little more.").max(4000) });
export const OpenProjectInput = z.object({ projectId: z.string().uuid(), /** a new conversation in the project, from its home */ fresh: z.boolean().optional() });
export const PinInput = z.object({ kind: z.enum(["thread", "project", "job"]), refId: z.string().uuid(), pinned: z.boolean() });
export const OpenJobInput = z.object({ jobId: z.string().uuid() });
