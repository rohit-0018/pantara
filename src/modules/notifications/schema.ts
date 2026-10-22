import { z } from "zod";
import { CATEGORIES, CATEGORY_LABEL } from "@/core/notify";

export { CATEGORIES, CATEGORY_LABEL }; // one list, kept beside notify() so a mail's footer names the category as the settings do (26 N-1)
export const CategorySchema = z.enum(CATEGORIES);

export const ReadInput = z.object({ id: z.string().uuid() });
/** Every kind at once, from the matrix's first row; security keeps its own rule and is never touched by it. */
export const SetPrefAllInput = z.object({ product: z.boolean(), email: z.enum(["each", "digest", "off"]).optional() });
export const SetPrefInput = z.object({
  category: CategorySchema,
  product: z.boolean(),
  email: z.enum(["each", "digest", "off"]),
});
