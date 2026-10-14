import { z } from "zod";
export const ScanInput = z.object({ site: z.string().trim().url().max(300).refine((u) => /^https?:\/\//i.test(u), "http or https only"), markets: z.array(z.string().trim().min(2).max(40)).max(5).default([]) });
export const PostProposedInput = z.object({ scanId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), price: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v)) });
export const ScanIdInput = z.object({ scanId: z.string().uuid() });
