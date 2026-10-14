import { z } from "zod";

export const FaultCodeInput = z.object({ code: z.string().regex(/^PT-[A-Z2-9]{6}$/) });

export const MemberStateInput = z.object({
  companyId: z.string().uuid(),
  state: z.enum(["active", "restricted", "suspended", "removed"]),
  reason: z.string().trim().min(3, "Write the reason; it is shown to them.").max(1000),
});

export const MakeInviteLinkInput = z.object({
  cap: z.coerce.number().int().min(1).max(1000),
  note: z.string().trim().max(200).optional(),
});

export const RevokeInviteLinkInput = z.object({ linkId: z.string().uuid() });
