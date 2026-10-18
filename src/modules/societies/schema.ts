import { z } from "zod";
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "A slug is 3–40 letters, digits or hyphens.");
export const DoorInput = z.object({ kind: z.enum(["open", "score_min", "field", "invite", "vote"]), min: z.coerce.number().int().min(0).max(100).optional(), fieldId: z.string().max(8).optional(), threshold: z.coerce.number().int().min(1).max(50).optional() });
export const CreateInput = z.object({ slug, name: z.string().trim().min(3).max(80), purpose: z.string().trim().min(10).max(2000), door: DoorInput });
export const SetDoorInput = z.object({ societyId: z.string().uuid(), door: DoorInput });
export const SocietyIdInput = z.object({ societyId: z.string().uuid() });
// a refusal carries its reason: the company is told why and what would change it (SPEC §Societies · 6)
export const DecideInput = z.object({ applicationId: z.string().uuid(), decision: z.enum(["admit", "refuse"]), reason: z.string().trim().max(1000).optional() })
  .refine((d) => d.decision !== "refuse" || !!d.reason, { message: "Write why they are refused; they are told the reason.", path: ["reason"] });
export const InviteIdInput = z.object({ inviteId: z.string().uuid() });
export const VoteInput = z.object({ applicationId: z.string().uuid(), vote: z.boolean() });
export const MemberInput = z.object({ societyId: z.string().uuid(), companyId: z.string().uuid(), reason: z.string().trim().max(1000).optional() });
// removing a member is lasting and says why: the company is told the reason and the door keeps it out until a runner lets it back (25 T-1)
export const RemoveInput = z.object({ societyId: z.string().uuid(), companyId: z.string().uuid(), reason: z.string().trim().min(3, "Write why they are removed; they are told the reason.").max(1000) });
// a post may answer another post in the room (25 T-3)
export const PostInput = z.object({ societyId: z.string().uuid(), body: z.string().trim().min(1).max(4000), replyTo: z.string().uuid().optional() });
