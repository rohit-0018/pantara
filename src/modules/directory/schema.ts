import { z } from "zod";
export const ShortlistInput = z.object({ companyId: z.string().uuid(), note: z.string().trim().max(300).optional() });
export const UnshortlistInput = z.object({ companyId: z.string().uuid() });
