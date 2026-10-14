import { z } from "zod";
export const OpenToInput = z.object({ otherCompanyId: z.string().uuid(), audience: z.enum(["parties", "members", "public"]) });
