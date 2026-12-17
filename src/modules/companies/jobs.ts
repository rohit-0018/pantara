// Background jobs owned by companies. companies.fileIndustryNote: a business's own words ("Something else", item 74.4) were filed by rule
// in the act; when a model is on, Pantara AI reads them against the whole list and moves them to the nearest sub-bracket if it differs.
// Idempotent: it reads the note as it stands and writes only a change.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { engine } from "@/core/ports/engine";
import { MAX_MORE_INDUSTRIES } from "@/core/industries";
import { log } from "@/core/log";

registerJob("companies.fileIndustryNote", async (payload) => {
  const { companyId } = payload as { companyId: string };
  const e = await engine();
  if (!e.fileWords) return;
  const note = await db().selectFrom("industry_notes").select(["words", "words_key", "filed_to"]).where("company_id", "=", companyId).executeTakeFirst();
  if (!note) return;
  const choices = await db().selectFrom("industries as i").innerJoin("industry_brackets as b", "b.id", "i.bracket_id").select(["i.id", "i.name", "b.name as bracket"]).orderBy("i.position").execute();
  const got = await e.fileWords({ words: note.words, choices }).catch((err: unknown) => { log.warn({ err: String(err) }, "filing an industry note failed"); return null; });
  if (!got?.ok || !got.id || got.id === note.filed_to) return;
  const to = got.id;
  await tx(async (t) => {
    const now = await t.selectFrom("industry_notes").select(["words_key", "filed_to"]).where("company_id", "=", companyId).forUpdate().executeTakeFirst();
    if (!now || now.words_key !== note.words_key) return; // the company wrote something else since
    await t.updateTable("industry_notes").set({ filed_to: to, filed_by: "engine" }).where("company_id", "=", companyId).execute();
    // the industry filed from the words moves with them; one the company picked itself is never touched
    const was = now.filed_to ? await t.selectFrom("company_industries").select(["main"]).where("company_id", "=", companyId).where("industry_id", "=", now.filed_to).where("source", "=", "filed").executeTakeFirst() : null;
    if (!was) return;
    await t.deleteFrom("company_industries").where("company_id", "=", companyId).where("industry_id", "=", now.filed_to!).where("source", "=", "filed").execute();
    const n = Number((await t.selectFrom("company_industries").select((eb) => eb.fn.countAll<string>().as("n")).where("company_id", "=", companyId).executeTakeFirstOrThrow()).n);
    if (n <= MAX_MORE_INDUSTRIES) await t.insertInto("company_industries").values({ company_id: companyId, industry_id: to, main: was.main, source: "filed" }).onConflict((oc) => oc.doNothing()).execute();
    await t.updateTable("industry_proposals").set({ nearest_id: to, updated_at: new Date() }).where("words_key", "=", now.words_key).where("state", "=", "waiting").execute();
  });
});
