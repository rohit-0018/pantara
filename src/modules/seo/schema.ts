import { z } from "zod";
import { MAX_PRICE_MINOR } from "@/core/money";
export const ScanInput = z.object({ site: z.string().trim().url().max(300).refine((u) => /^https?:\/\//i.test(u), "http or https only"), markets: z.array(z.string().trim().min(2).max(40)).max(5).default([]) });
export const PostProposedInput = z.object({ scanId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), price: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v)).refine((v) => v <= MAX_PRICE_MINOR, "The price can be at most 10,000,000.") }); // 0 is "unpriced", refused by the act (25 I-4)

// AI answers (GEO spec §6.1, §8): the business and up to eight rivals, prompts of a few words to a short paragraph, and a run of 1-3 asks each.
const Brand = z.object({ name: z.string().trim().min(1, "Name the business.").max(80), domains: z.array(z.string().trim().max(200)).max(5).default([]), aliases: z.array(z.string().trim().max(80)).max(8).default([]) });
export const SetBrandsInput = z.object({ target: Brand, competitors: z.array(Brand).max(8, "Up to eight competitors.").default([]) });
export const AddPromptInput = z.object({ text: z.string().trim().min(3, "Write the question.").max(500), language: z.string().trim().min(2).max(10).default("en"), market: z.string().trim().max(40).optional() });
export const EditPromptInput = z.object({ promptId: z.string().uuid(), text: z.string().trim().min(3, "Write the question.").max(500) });
export const RetirePromptInput = z.object({ promptId: z.string().uuid() });
export const RunAnswersInput = z.object({ repeats: z.coerce.number().int().min(1).max(3).default(1) });
export const SetWeeklyInput = z.object({ on: z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean()), repeats: z.coerce.number().int().min(1).max(3).default(1) });
