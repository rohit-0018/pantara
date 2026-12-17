// The reads every reader of the two lists shares (the Studio, the Market, the Directory, societies, Settings, sign-up), so no module has to
// import another to know a company's industry or the fields of work by bracket (client checklist, items 74.6 and 77.4).
import { sql } from "kysely";
import { db } from "./db/client";

/** A company's industries: its sub-brackets (main first) and the brackets they sit in. Empty for none. */
export async function industryTagsOf(companyId: string | null | undefined): Promise<{ subs: string[]; brackets: string[]; names: string[] }> {
  if (!companyId) return { subs: [], brackets: [], names: [] };
  const rows = await db().selectFrom("company_industries as ci").innerJoin("industries as i", "i.id", "ci.industry_id").innerJoin("industry_brackets as b", "b.id", "i.bracket_id")
    .select(["i.id", "i.bracket_id", "i.name", "b.name as bracket"]).where("ci.company_id", "=", companyId).orderBy("ci.main", "desc").orderBy("i.position").execute();
  return { subs: rows.map((r) => r.id), brackets: [...new Set(rows.map((r) => r.bracket_id))], names: rows.map((r) => `${r.name} (${r.bracket})`) };
}

export type IndustryTree = { id: string; name: string; subs: { id: string; name: string; licence: string | null; sic: string[]; nace: string[]; naics: string[] }[] }[];

/** The one industry list, by bracket, in the client's order: what every picker and filter shows. */
export async function industryTree(): Promise<IndustryTree> {
  const [brackets, subs] = await Promise.all([
    db().selectFrom("industry_brackets").select(["id", "name"]).orderBy("position").execute(),
    db().selectFrom("industries").select(["id", "bracket_id", "name", "licence_kind", "sic", "nace", "naics"]).orderBy("position").orderBy("name").execute(),
  ]);
  return brackets.map((b) => ({ id: b.id, name: b.name, subs: subs.filter((x) => x.bracket_id === b.id).map((x) => ({ id: x.id, name: x.name, licence: x.licence_kind, sic: x.sic, nace: x.nace, naics: x.naics })) }));
}

export type FieldTree = { id: string; name: string; gloss: string; hue: string; fields: { id: string; name: string; gloss: string; licence: string | null; open: boolean }[] }[];

/** The one fields-of-work list, by bracket, in the client's order, with Other work last on its own; retired fields (Capital, Introductions)
 *  are never in it. What the Market filters, the Directory, societies, Settings and sign-up offer. */
export async function fieldTree(): Promise<FieldTree> {
  const [brackets, fields] = await Promise.all([
    db().selectFrom("field_brackets").select(["id", "name", "gloss", "hue_solid"]).orderBy("position").execute(),
    db().selectFrom("fields").select(["id", "name", "gloss", "bracket_id", "requires_licence_kind", "open"]).where("retired_to", "is", null).orderBy("position").execute(),
  ]);
  const tree: FieldTree = brackets.map((b) => ({ id: b.id, name: b.name, gloss: b.gloss, hue: b.hue_solid, fields: fields.filter((f) => f.bracket_id === b.id).map((f) => ({ id: f.id, name: f.name, gloss: f.gloss, licence: f.requires_licence_kind, open: f.open })) }));
  const loose = fields.filter((f) => !f.bracket_id || !brackets.some((b) => b.id === f.bracket_id));
  if (loose.length) tree.push({ id: "", name: "Other work", gloss: "Work none of the brackets covers", hue: "#6b6158", fields: loose.map((f) => ({ id: f.id, name: f.name, gloss: f.gloss, licence: f.requires_licence_kind, open: f.open })) });
  return tree.filter((b) => b.fields.length);
}

/** Companies in an industry: a sub-bracket's id, or a bracket's for every sub-bracket in it. For the Directory and the Market filters. */
export const inIndustrySql = (companyRef: string, industry: string) =>
  sql<boolean>`exists (select 1 from company_industries ci join industries i on i.id = ci.industry_id where ci.company_id = ${sql.ref(companyRef)} and (i.id = ${industry} or i.bracket_id = ${industry}))`;
