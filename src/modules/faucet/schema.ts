import { z } from "zod";

export const ClaimInput = z.object({
  address: z.string().trim().regex(/^0x[0-9a-fA-F]{40}$/, "A wallet address: 0x followed by 40 letters and digits."),
  ip: z.string().max(64).nullable().optional(),
});
