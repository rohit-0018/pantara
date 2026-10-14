import { z } from "zod";
export const SubscribeInput = z.object({ plan: z.enum(["standard", "operator", "house"]) });
export const SubscriptionIdInput = z.object({ subscriptionId: z.string().uuid(), reference: z.string().trim().min(2).max(120).optional() });
