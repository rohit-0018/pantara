import { z } from "zod";

export const CheckKindSchema = z.enum(["person", "entity", "investor"]);

export const StartCheckInput = z.object({
  kind: CheckKindSchema,
  note: z.string().trim().max(500).optional(),
});

export const RecordResultInput = z.object({
  checkId: z.string().uuid(),
  result: z.enum(["passed", "failed"]),
  notes: z.string().trim().max(1000).optional(),
});

export const KIND_LABEL: Record<z.infer<typeof CheckKindSchema>, string> = {
  person: "Identity check",
  entity: "Company check",
  investor: "Investor check",
};
