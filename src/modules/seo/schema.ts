import { z } from "zod";
import { MAX_PRICE_MINOR } from "@/core/money";
export const ScanInput = z.object({ site: z.string().trim().url().max(300).refine((u) => /^https?:\/\//i.test(u), "http or https only"), markets: z.array(z.string().trim().max(40).refine((m) => m === "*" || m.length >= 2, "A country or a language")).max(5).default([]) });
/** One of the company's checked sites, checked again every week or not (client call 2026-12-07). */
export const WatchSiteInput = z.object({ site: z.string().trim().url().max(300), on: z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean()) });
export const PostProposedInput = z.object({ scanId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), price: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v)).refine((v) => v <= MAX_PRICE_MINOR, "The price can be at most 10,000,000.") }); // 0 is "unpriced", refused by the act (25 I-4)

// AI answers (GEO spec §6.1, §8): the business and up to eight rivals, prompts of a few words to a short paragraph, and a run of 1-3 asks each.
const Brand = z.object({ name: z.string().trim().min(1, "Name the business.").max(80), domains: z.array(z.string().trim().max(200)).max(5).default([]), aliases: z.array(z.string().trim().max(80)).max(8).default([]) });
export const SetBrandsInput = z.object({ projectId: z.string().uuid().optional(), target: Brand, competitors: z.array(Brand).max(8, "Up to eight competitors.").default([]) });
export const FUNNEL = ["awareness", "discovery", "consideration", "comparison", "purchase", "post_purchase"] as const;
export const AddPromptInput = z.object({ projectId: z.string().uuid().optional(), /** added from Pantara AI's suggestions (G9): provenance ai_suggested */ suggested: z.boolean().optional(), topic: z.string().trim().max(60).optional().or(z.literal("").transform(() => undefined)), funnel: z.enum(FUNNEL).optional().or(z.literal("").transform(() => undefined)), text: z.string().trim().min(3, "Write the question.").max(500), language: z.string().trim().min(2).max(10).default("en"), market: z.string().trim().max(40).optional() });
export const EditPromptInput = z.object({ promptId: z.string().uuid(), text: z.string().trim().min(3, "Write the question.").max(500) });
export const RetirePromptInput = z.object({ promptId: z.string().uuid() });
/** A brand project (owner 2026-11-28: several brands per company): its own business, competitors, prompts, runs and weekly schedule. */
export const CreateBrandProjectInput = z.object({ name: z.string().trim().min(1, "Name the brand.").max(80), market: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "A two-letter country code, such as GB.").optional().or(z.literal("").transform(() => undefined)) });
export const RunAnswersInput = z.object({ projectId: z.string().uuid().optional(), repeats: z.coerce.number().int().min(1).max(3).default(1) });
export const SetWeeklyInput = z.object({ projectId: z.string().uuid().optional(), on: z.preprocess((v) => v === true || v === "1" || v === "true" || v === "on", z.boolean()), repeats: z.coerce.number().int().min(1).max(3).default(1) });
/** An opportunity marked done: it becomes an experiment against the run it came from (GEO spec §6.5, §25). */
export const MarkDoneInput = z.object({ runId: z.string().uuid(), key: z.string().trim().min(1).max(600), title: z.string().trim().min(1).max(300), prompts: z.array(z.string().max(500)).max(25).default([]) });
export const ShareRunInput = z.object({ runId: z.string().uuid() });
/** A competitor the answers kept naming, tracked in one press (GEO spec §22.1: discovery with human approval). */
export const TrackCompetitorInput = z.object({ projectId: z.string().uuid().optional(), name: z.string().trim().min(2).max(80) });
/** The business's own facts, that what AI says about it is checked against (GEO spec §21). */
export const SetFactsInput = z.object({ projectId: z.string().uuid().optional(), facts: z.string().trim().max(4000) });
const SITE_SAYS = "A website address, like yourbusiness.co.uk.";
/** A business check of one site (Checklist 25): a bare domain is read as https. */
export const BusinessCheckInput = z.object({ site: z.string().trim().max(300).transform((s) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)).pipe(z.string().url(SITE_SAYS).refine((u) => /^https?:\/\/[^/\s]+\.[^/\s]+/i.test(u), SITE_SAYS)) });
