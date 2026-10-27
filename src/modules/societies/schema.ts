import { z } from "zod";
import { DOOR_KINDS, DOOR_ASKS } from "./doors";
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "A slug is 3–40 letters, digits or hyphens.");
// every door's asks, read from the registry: a new kind of door adds no field here (SPEC §Societies L326)
export const DoorInput = z.object({ kind: z.enum(DOOR_KINDS), ...Object.fromEntries(DOOR_ASKS.map((a) => [a.key, a.type === "number" ? z.coerce.number().int().min(a.min ?? 0).max(a.max ?? 10_000).optional() : z.string().max(8).optional()])) }) as unknown as z.ZodType<{ kind: string } & Record<string, unknown>>;
export const CreateInput = z.object({ slug, name: z.string().trim().min(3).max(80), purpose: z.string().trim().min(10).max(2000), door: DoorInput });
export const SetDoorInput = z.object({ societyId: z.string().uuid(), door: DoorInput });
export const SocietyIdInput = z.object({ societyId: z.string().uuid() });
// a refusal carries its reason: the company is told why and what would change it (SPEC §Societies · 6)
export const DecideInput = z.object({ applicationId: z.string().uuid(), decision: z.enum(["admit", "refuse"]), reason: z.string().trim().max(1000).optional() })
  .refine((d) => d.decision !== "refuse" || !!d.reason, { message: "Write why they are refused; they are told the reason.", path: ["reason"] });
export const InviteIdInput = z.object({ inviteId: z.string().uuid() });
export const VoteInput = z.object({ applicationId: z.string().uuid(), vote: z.boolean() });
// the owner names or unnames an admin, who runs the room beside it (SPEC §Societies L331)
export const RoleInput = z.object({ societyId: z.string().uuid(), companyId: z.string().uuid(), admin: z.boolean() });
export const MemberInput = z.object({ societyId: z.string().uuid(), companyId: z.string().uuid(), reason: z.string().trim().max(1000).optional() });
// removing a member is lasting and says why: the company is told the reason and the door keeps it out until a runner lets it back (25 T-1)
export const RemoveInput = z.object({ societyId: z.string().uuid(), companyId: z.string().uuid(), reason: z.string().trim().min(3, "Write why they are removed; they are told the reason.").max(1000) });
// a post may answer another post in the room (25 T-3)
export const PostInput = z.object({ societyId: z.string().uuid(), body: z.string().trim().min(1).max(4000), replyTo: z.string().uuid().optional() });
