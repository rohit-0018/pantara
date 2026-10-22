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
  inDirectory: z.boolean().optional(),
  registeredIn: shortText(120).optional(),
  website: z.string().trim().url().max(500).optional().or(z.literal("")),
  registrationNumber: shortText(120).optional(),
});
export const CreateCompanyInput = z.object({
  kind: z.enum(["company", "individual"]).default("company"),
  name: shortText(120).min(1, "Say the name: your own, or the company's."),
  handle,
  registeredIn: shortText(120).optional(),
  website: z.string().trim().url("Use a working web address (https://…)").max(500).optional().or(z.literal("")),
  registrationNumber: shortText(120).optional(),
  location: shortText(120).optional(),
  trade: shortText(120).optional(),
  country: shortText(120).optional(),
  contractLaw: shortText(120).optional(),
});
export const RequestJoinInput = z.object({ companyId: z.string().uuid() });
export const DecideJoinRequestInput = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["accept", "decline"]),
  role: z.enum(["manager", "viewer"]).default("viewer"),
});
export const WithdrawJoinRequestInput = z.object({ requestId: z.string().uuid() });
export const SetFieldsInput = z.object({ worked: z.array(z.string().max(8)).max(12), wanted: z.array(z.string().max(8)).max(12) });
export const ChangeHandleInput = z.object({ handle });
