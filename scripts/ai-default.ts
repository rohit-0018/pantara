// npm run release runs this after the migrations: plans cut before 2026-11-27 left Pantara AI's rows on the market; it moves them, once.
// A row the member set to the market themselves (byPicked) stays; running it again changes nothing.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { db } = await import("../src/core/db/client");
const { aiByDefault } = await import("../src/modules/studio/ai-default");
const plans = await db().selectFrom("studio_plans").select(["id", "rows"]).where("state", "!=", "posted").execute();
let rows = 0, changed = 0;
for (const p of plans) {
  const r = aiByDefault(p.rows as Parameters<typeof aiByDefault>[0]);
  if (!r.moved) continue;
  await db().updateTable("studio_plans").set({ rows: JSON.stringify(r.rows) }).where("id", "=", p.id).execute();
  rows += r.moved; changed++;
}
console.log(`ai-default ok — ${rows} rows in ${changed} plans set to Pantara AI`);
await db().destroy();
