import { z } from "zod";

export const CreateProjectInput = z.object({ title: z.string().trim().min(3).max(160), objective: z.string().trim().max(4000).optional(), jobIds: z.array(z.string().uuid()).max(50).default([]) });
export const ProjectJobInput = z.object({ projectId: z.string().uuid(), jobId: z.string().uuid() });
export const ReorderInput = z.object({ projectId: z.string().uuid(), jobIds: z.array(z.string().uuid()).min(1).max(50) });
export const DependencyInput = z.object({ projectId: z.string().uuid(), jobId: z.string().uuid(), dependsOnJobId: z.string().uuid() });
export const InviteInput = z.object({ projectId: z.string().uuid(), companyId: z.string().uuid(), part: z.string().trim().min(1).max(200) });
export const RespondInput = z.object({ projectId: z.string().uuid(), decision: z.enum(["join", "decline"]) });
