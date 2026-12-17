// Which model does which work (Checklist Part 5 item 65: "Routine work uses cheaper AI; planning uses the best"). One table: each kind of
// task names a tier, each tier names the model from the environment. A call site asks `modelFor(kind)`; a member's own pick in the Studio
// (req.model) still wins where the member chooses, and a site keeps its own model when one is set. Pure, apart from reading env().
import { env } from "../env";

/** best: the top model, for planning and for work a member pays credits to have made. chat: the Studio's conversation. cheap: routine
 *  reading, sizing, checking and drafting, where a smaller model answers as well. site: a website, its own model when one is set. */
export type ModelTier = "best" | "chat" | "cheap" | "site";

export const ROUTES = {
  plan: "best", // cutting a goal into a plan of jobs (the cut)
  piece: "best", // a piece Pantara AI makes for credits
  site: "site", // a website Pantara AI makes, and its fixes
  chat: "chat", // the Studio's conversation turn
  answer: "cheap", // the assistant's read-only answers
  draft: "cheap", // a job drafted from a description, an outreach note
  scope: "cheap", // the free check before a first run, and sizing a change
  assess: "cheap", // checking a delivery against its checks
  critique: "cheap", // reading a website's screenshots for what to fix
  suggest: "cheap", // suggesting questions to ask AI assistants
  photo: "cheap", // does this photo fit this spot (yes or no)
  read: "cheap", // reading a document a project attached
  watch: "cheap", // the daily watch's notes, where words are written
  file: "cheap", // filing "something else" under the nearest industry, drafting a work card from public pages (sign-up)
} as const satisfies Record<string, ModelTier>;
export type TaskKind = keyof typeof ROUTES;

export function modelOfTier(tier: ModelTier): string {
  const e = env();
  return tier === "best" ? e.ENGINE_MODEL : tier === "chat" ? e.ENGINE_MODEL_CHAT : tier === "cheap" ? e.ENGINE_MODEL_CHEAP : e.ENGINE_MODEL_SITE ?? e.ENGINE_MODEL;
}

/** The model for a kind of task. */
export const modelFor = (kind: TaskKind): string => modelOfTier(ROUTES[kind]);
