import { z } from "zod";
export const AppealInput = z.object({ companyId: z.string().uuid().optional(), reportId: z.string().uuid().optional().nullable(), about: z.string().trim().min(3).max(200), body: z.string().trim().min(10).max(4000) });
export const ReportCompanyInput = z.object({ companyId: z.string().uuid(), reason: z.string().trim().min(10).max(2000), evidence: z.string().trim().max(2000).optional() });
export const DecideAppealInput = z.object({ appealId: z.string().uuid(), decision: z.enum(["upheld", "dismissed"]), reason: z.string().trim().min(3).max(2000) });
