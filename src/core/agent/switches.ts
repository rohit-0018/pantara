// The Studio's costly tools, each switched on or off by an operator at /ops/settings (design/31 §Switching it all off), with no deploy:
// one settings_kv row (scope platform, key studio_tools), read at most every 30 s. A tool whose service has no key on the host is off
// whatever the row says, and an off tool is never offered to the model.
import { db } from "../db/client";
import { log } from "../log";
import { sandbox, workspacePort } from "../ports/sandbox";
import { env } from "../env";

export type StudioTools = { /** run_code, E2B */ code: boolean; /** the code workspace, E2B (design/31 G11): still only on the plans that carry it */ workspace: boolean; /** web_fetch */ fetch: boolean; /** extended thinking on Claude models */ thinking: boolean };
export const STUDIO_TOOLS_KEY = "studio_tools";
/** With no row: reading a link costs only tokens, so it is on; code is on once the host has its key. Thinking is ENGINE_THINKING's, not the row's. */
export const TOOL_DEFAULTS: StudioTools = { code: true, workspace: true, fetch: true, thinking: false };

let cached: { at: number; v: StudioTools } | null = null;

/** What the operator set, merged over the defaults (the row as saved, before any key is checked). */
export async function savedStudioTools(): Promise<StudioTools> {
  const row = await db().selectFrom("settings_kv").select("value").where("scope", "=", "platform").where("key", "=", STUDIO_TOOLS_KEY).executeTakeFirst();
  const v = (row?.value ?? {}) as Partial<Record<keyof StudioTools, unknown>>;
  return { code: typeof v.code === "boolean" ? v.code : TOOL_DEFAULTS.code, workspace: typeof v.workspace === "boolean" ? v.workspace : TOOL_DEFAULTS.workspace, fetch: typeof v.fetch === "boolean" ? v.fetch : TOOL_DEFAULTS.fetch, thinking: typeof v.thinking === "boolean" ? v.thinking : TOOL_DEFAULTS.thinking };
}

/** What the Studio may use this turn. A row that cannot be read leaves the costly tools off, never on. */
export async function studioTools(): Promise<StudioTools> {
  if (cached && Date.now() - cached.at < 30_000) return cached.v;
  const saved = await savedStudioTools().catch((e) => { log.error({ err: String(e) }, "studio tools unreadable"); return { code: false, workspace: false, fetch: false, thinking: false }; });
  // thinking is the host's: ENGINE_THINKING, on unless set to false (user 2026-11-27); the /ops switch no longer moves it
  const v = { ...saved, code: saved.code && !!sandbox(), workspace: saved.workspace && !!workspacePort(), thinking: env().ENGINE_THINKING };
  cached = { at: Date.now(), v };
  return v;
}

/** Read the row again on the next turn (after a save here; other processes within 30 s). */
export function forgetStudioTools() { cached = null; }
export const _resetStudioToolsForTests = forgetStudioTools;
