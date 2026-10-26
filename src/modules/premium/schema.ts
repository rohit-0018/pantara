import { z } from "zod";
export const SubscribeInput = z.object({ plan: z.enum(["standard", "operator", "house"]) });
export const SubscriptionIdInput = z.object({ subscriptionId: z.string().uuid(), reference: z.string().trim().min(2).max(120).optional() });
/** The operator sets what a plan costs and allows (SCOPE "tools to run and look after the platform"); the client's prices land here, not in code. */
const noLimit = z.string().trim().regex(/^no limit$/i).transform(() => Infinity);
export const UpdatePlanInput = z.object({
  code: z.enum(["standard", "operator", "house"]), name: z.string().trim().min(1).max(40).optional(),
  monthlyMinor: z.coerce.bigint().nonnegative().optional(), creditsMonthly: z.coerce.number().int().min(0).max(100000).optional(),
  openJobs: z.union([noLimit, z.coerce.number().int().min(1).max(10000)]).optional(), projects: z.union([noLimit, z.coerce.number().int().min(0).max(10000)]).optional(), rooms: z.union([noLimit, z.coerce.number().int().min(0).max(10000)]).optional(), // "no limit" is stored as null (Plans p3)
  feeBps: z.coerce.number().int().min(0).max(5000).optional(), seoScan: z.boolean().optional(),
});
