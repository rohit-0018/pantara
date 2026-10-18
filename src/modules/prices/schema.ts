import { z } from "zod";
import { CURRENCIES } from "@/core/money";
export const StatsParams = z.object({ field: z.string().max(8).optional(), days: z.coerce.number().int().min(7).max(730).optional(), sizeMin: z.string().regex(/^\d+$/).optional(), sizeMax: z.string().regex(/^\d+$/).optional(), currency: z.enum(CURRENCIES).optional() });
export const SaveViewInput = z.object({ name: z.string().trim().min(1).max(80), params: StatsParams });
export const ViewIdInput = z.object({ viewId: z.string().uuid() });
export const SetAlertInput = z.object({ fieldId: z.string().trim().min(2).max(8), metric: z.enum(["p50", "p25", "p75"]).default("p50"), direction: z.enum(["above", "below"]), threshold: z.union([z.bigint(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v)), currency: z.enum(CURRENCIES).default("GBP") });
export const AlertIdInput = z.object({ alertId: z.string().uuid() });
