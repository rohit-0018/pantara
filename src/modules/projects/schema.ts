import { z } from "zod";
import { BusinessProfile, TOOLS_FOR } from "./profile";

/** A link a project points at: http or https only, never a script or file address (client call 2026-11-07). */
export const ReferenceLink = z.string().trim().max(300).url().refine((u) => /^https?:\/\//i.test(u), "Links must start with http:// or https://");
const Brief = {
  existingBusiness: z.boolean().default(false),
  context: z.string().trim().max(2000).optional(),
  /** the existing-business step (client call 2026-11-07): required whenever existingBusiness is turned on */ profile: BusinessProfile.optional(),
  references: z.array(ReferenceLink).max(8).default([]),
  /** people of the same company, by person id */ collaboratorIds: z.array(z.string().uuid()).max(20).default([]),
};
export const NEED_PROFILE = "Say the type, monthly revenue, website and goal of the business.";
const toolsFit = (b: { profile?: BusinessProfile }, ctx: z.RefinementCtx) => {
  if (b.profile?.tools.some((t) => !TOOLS_FOR[b.profile!.type].includes(t))) ctx.addIssue({ code: "custom", path: ["profile", "tools"], message: "That tool is not offered for this type of business." });
};
const needProfile = (b: { existingBusiness: boolean; profile?: BusinessProfile }, ctx: z.RefinementCtx) => {
  if (!b.existingBusiness) return;
  if (!b.profile) return ctx.addIssue({ code: "custom", path: ["profile"], message: NEED_PROFILE });
  toolsFit(b, ctx);
};
export const CreateProjectInput = z.object({ title: z.string().trim().min(3).max(160), objective: z.string().trim().max(4000).optional(), jobIds: z.array(z.string().uuid()).max(50).default([]), ...Brief }).superRefine(needProfile);
// a missing profile is the act's to judge: a project made before the step (0084) keeps its edits (review 2026-11-17)
export const UpdateBriefInput = z.object({ projectId: z.string().uuid(), ...Brief }).superRefine(toolsFit);
export const FromPlanInput = z.object({ planId: z.string().uuid() });
// pieces Pantara AI made in one conversation (a logo, a website) gathered into one project (owner 2026-12-03)
export const FromPiecesInput = z.object({ planIds: z.array(z.string().uuid()).min(1).max(12), title: z.string().trim().min(3).max(160) });
export const ProjectJobInput = z.object({ projectId: z.string().uuid(), jobId: z.string().uuid() });
export const ReorderInput = z.object({ projectId: z.string().uuid(), jobIds: z.array(z.string().uuid()).min(1).max(50) });
export const DependencyInput = z.object({ projectId: z.string().uuid(), jobId: z.string().uuid(), dependsOnJobId: z.string().uuid() });
export const InviteInput = z.object({ projectId: z.string().uuid(), companyId: z.string().uuid(), part: z.string().trim().min(1).max(200) });
export const RespondInput = z.object({ projectId: z.string().uuid(), decision: z.enum(["join", "decline"]) });
export const RepriceInput = z.object({ projectId: z.string().uuid(), percent: z.number().int().min(-90).max(500).refine((n) => n !== 0, "Say how much: 10 for ten percent more, -10 for ten percent less.") });
