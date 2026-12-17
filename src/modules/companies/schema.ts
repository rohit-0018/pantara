import { MAX_WORK_FIELDS } from "@/core/industries";
import { z } from "zod";
import { email, handle, shortText } from "../accounts/schema";

export const role = z.enum(["owner", "manager", "viewer"]);

export const InviteMemberInput = z.object({ email, role });
export const WithdrawInviteInput = z.object({ inviteId: z.string().uuid() });
export const AcceptInviteInput = z.object({ token: z.string().min(10).max(200) });
export const ChangeRoleInput = z.object({ personId: z.string().uuid(), role });
export const RemoveMemberInput = z.object({ personId: z.string().uuid() });
export const TransferOwnershipInput = z.object({ personId: z.string().uuid() });
export const UpdateCompanyInput = z.object({
  name: shortText(120).min(1).optional(),
  trade: shortText(120).optional(),
  location: shortText(120).optional(),
  size: z.enum(["1", "2-10", "11-50", "51-200", "201+"]).optional(),
  description: shortText(4000).optional(),
  registeredIn: shortText(80).optional(),
  website: shortText(300).optional(),
  registrationNumber: shortText(60).optional(),
  registrationPending: z.boolean().optional(),
  inDirectory: z.boolean().optional(),
  hideConnections: z.boolean().optional(),
});
// a worker picks up to five fields of work (client checklist, item 76); what a company wants to be found for stays wider
export const SetFieldsInput = z.object({ worked: z.array(z.string().max(8)).max(MAX_WORK_FIELDS, `Pick up to ${MAX_WORK_FIELDS} fields of work.`).transform((a) => [...new Set(a)]), wanted: z.array(z.string().max(8)).max(12).transform((a) => [...new Set(a)]) });
export const ChangeHandleInput = z.object({ handle });

export const COMPANY_SIZES = ["1", "2-10", "11-50", "51-200", "201+"] as const;
/** "Just me" makes the person's own record from their @tag and name; "A company" names its own (Kirill 2026-10-21, stage 3). */
export const CreateCompanyInput = z.object({
  kind: z.enum(["individual", "company"]),
  name: shortText(120).optional(),
  handle: handle.optional(),
  registeredIn: shortText(80).optional(),
  website: shortText(300).optional(),
  registrationNumber: shortText(60).optional(),
  registrationPending: z.boolean().optional(),
  size: z.enum(COMPANY_SIZES).optional(),
});
export const RequestToJoinInput = z.object({
  companyId: z.string().uuid().optional(),
  typedName: shortText(120).optional(),
  typedWebsite: shortText(300).optional(),
}).refine((i) => i.companyId || i.typedName, { message: "Pick a company, or type its name." });
export const DecideJoinRequestInput = z.object({
  requestId: z.string().uuid(),
  accept: z.boolean(),
  role: z.enum(["manager", "viewer"]).default("manager"),
});
export const SetModelKeyInput = z.object({ provider: z.enum(["openrouter", "anthropic"]), key: z.string().trim().min(20).max(300).regex(/^[\x21-\x7e]+$/, "That is not a valid key: a key has no spaces, line breaks or accented letters. Copy it again from the provider."), model: z.string().trim().max(120).regex(/^[\w.:/-]*$/).optional() });
