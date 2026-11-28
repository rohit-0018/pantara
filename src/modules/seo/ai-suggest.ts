// Customer questions to track, suggested by Pantara AI (GEO spec §6.1, §8.1; G9): from the brand's name, its site's home page, its facts,
// market and competitors. Nothing is saved: the member adds the ones it wants, each marked "AI suggested" (provenance ai_suggested).
import { db } from "@/core/db/client";
import { engine, metered } from "@/core/ports/engine";
import { fetchSite, extract } from "./analyse";

export { AI_SUGGEST_CALL } from "./ai-surfaces"; // unpriced for now (owner 2026-11-28: credits decided later; OPEN-ASKS A4)
import { AI_SUGGEST_CALL } from "./ai-surfaces";

/** The home page as a few lines a model can read: title, description and the visible text's start; null when it cannot be read. */
async function siteText(domain: string | undefined): Promise<string | null> {
  if (!domain) return null;
  try {
    const r = await fetchSite(`https://${domain}/`);
    if (r.status >= 400) return null;
    const f = extract(r.status, r.body);
    const text = r.body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return [f.title, f.description, text.slice(0, 2000)].filter(Boolean).join("\n");
  } catch { return null; }
}

export async function promptIdeas(companyId: string, personId: string, projectId: string) {
  const p = await db().selectFrom("ai_vis_projects").select(["id", "name", "market", "facts"]).where("id", "=", projectId).where("company_id", "=", companyId).executeTakeFirst();
  if (!p) return { ok: false as const, says: "No such brand." };
  const [brands, prompts] = await Promise.all([
    db().selectFrom("ai_vis_brands").select(["name", "is_target", "domains"]).where("project_id", "=", p.id).where("active", "=", true).execute(),
    db().selectFrom("ai_vis_prompts as q").innerJoin("ai_vis_prompt_versions as v", "v.prompt_id", "q.id").select("v.text").where("q.project_id", "=", p.id).where("q.active", "=", true).execute(),
  ]);
  const target = brands.find((b) => b.is_target);
  if (!target) return { ok: false as const, says: "Name the business first, with its website." };
  const eng = await engine();
  if (!eng.suggestPrompts) return { ok: false as const, says: "No AI model is connected here." };
  const site = await siteText(target.domains[0]);
  const req = { business: target.name, site, facts: p.facts, market: p.market, competitors: brands.filter((b) => !b.is_target).map((b) => b.name), existing: prompts.map((x) => x.text) };
  const m = await metered({ companyId, personId }, AI_SUGGEST_CALL, { projectId: p.id }, async (signal) => {
    const r = await eng.suggestPrompts!({ ...req, signal });
    return r.ok ? { outcome: "answered" as const, ideas: r.ideas, usage: r.usage } : { outcome: "error" as const, reason: r.reason };
  }, 45_000).catch(() => null);
  if (!m || m.result.outcome !== "answered") return { ok: false as const, says: "No suggestions came back; try again in a moment." };
  return { ok: true as const, ideas: (m.result as { ideas: { text: string; topic: string; funnel: string; branded: boolean }[] }).ideas, readSite: !!site };
}
