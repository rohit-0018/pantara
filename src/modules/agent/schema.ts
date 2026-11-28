import { z } from "zod";
export const GOALS = ["found", "scale", "both"] as const;
export type Goal = (typeof GOALS)[number];
export const SayInput = z.object({ threadId: z.string().uuid().optional().nullable(), message: z.string().trim().min(2, "Say a little more.").max(16000),
  /** what a new conversation is for, picked before its first words; ignored on one already open */ goal: z.enum(GOALS).optional().nullable(),
  /** the page a conversation started from (the Dock, design/34 cycle 3): kept on a new conversation as its screen */ screen: z.string().max(200).regex(/^\/[\w\-/[\].?=&%]*$/).optional().nullable(),
  /** Retry or Edit (design/31 G9): these words take the place of the member's last message (true) or of that member message (its id),
   *  which with everything after it is set aside as a version the member can switch back to */ redo: z.union([z.boolean(), z.string().uuid()]).optional() });
export const SwitchBranchInput = z.object({ threadId: z.string().uuid(), branchId: z.string().uuid() });
export const OpenProjectInput = z.object({ projectId: z.string().uuid(), /** a new conversation in the project, from its home */ fresh: z.boolean().optional() });
export const PinInput = z.object({ kind: z.enum(["thread", "project", "job"]), refId: z.string().uuid(), pinned: z.boolean() });
export const DeleteThreadInput = z.object({ threadId: z.string().uuid() });
export const RenameThreadInput = z.object({ threadId: z.string().uuid(), title: z.string().trim().min(1, "Give it a name.").max(120, "Keep the name under 120 characters.") });
export const OpenJobInput = z.object({ jobId: z.string().uuid() });
