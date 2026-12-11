import { z } from "zod";

export const FaultCodeInput = z.object({ code: z.string().regex(/^PT-[A-Z2-9]{6}$/) });

export const MemberStateInput = z.object({
  companyId: z.string().uuid(),
  state: z.enum(["active", "restricted", "suspended", "removed"]),
  reason: z.string().trim().min(3, "Write the reason; it is shown to them.").max(1000),
});

/** One person, on a company or on none (B11). */
export const PersonStateInput = z.object({
  personId: z.string().uuid(),
  state: z.enum(["active", "suspended"]),
  reason: z.string().trim().min(3, "Write the reason; it is shown to them.").max(1000),
});

export const MakeInviteLinkInput = z.object({
  cap: z.coerce.number().int().min(1).max(1000),
  note: z.string().trim().max(200).optional(),
});

export const RevokeInviteLinkInput = z.object({ linkId: z.string().uuid() });

/** An operator hands a room whose runner can no longer act to one of its members (27 S-6). */
export const TransferRoomInput = z.object({
  societyId: z.string().uuid(),
  companyId: z.string().uuid({ message: "Pick the member company that will run the room." }),
  reason: z.string().trim().min(3, "Write the reason; it is kept in the audit log and shown to them.").max(1000),
});
