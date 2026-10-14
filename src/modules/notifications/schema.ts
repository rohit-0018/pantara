import { z } from "zod";

export const CATEGORIES = ["jobs", "messages", "vouches", "societies", "projects", "money", "security", "system"] as const;
export const CategorySchema = z.enum(CATEGORIES);

export const ReadInput = z.object({ id: z.string().uuid() });
export const SetPrefInput = z.object({
  category: CategorySchema,
  product: z.boolean(),
  email: z.enum(["each", "digest", "off"]),
});

export const CATEGORY_LABEL: Record<(typeof CATEGORIES)[number], string> = {
  jobs: "Jobs you posted or hold", messages: "Messages", vouches: "Vouches", societies: "Societies", projects: "Projects", money: "Money", security: "Security and your account", system: "Platform notices",
};
