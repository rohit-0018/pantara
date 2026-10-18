import { z } from "zod";
import { MAX_PRICE_MINOR } from "@/core/money";
export const ScanInput = z.object({ site: z.string().trim().url().max(300).refine((u) => /^https?:\/\//i.test(u), "http or https only"), markets: z.array(z.string().trim().min(2).max(40)).max(5).default([]) });
export const PostProposedInput = z.object({ scanId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), price: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v)).refine((v) => v <= MAX_PRICE_MINOR, "The price can be at most 10,000,000.") }); // 0 is "unpriced", refused by the act (25 I-4)
export const ScanIdInput = z.object({ scanId: z.string().uuid() });
