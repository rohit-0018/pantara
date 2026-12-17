// The two lists as data (client checklist, Part 6 items 73-77): field brackets and fields of work, industry brackets and industries. One
// writer for seed:system and for the tests that need the real lists, so both see the same rows. Idempotent: a release runs it every time.
// Today's fields keep their ids and take their sub-bracket's name and bracket; Capital and Introductions are retired but kept, so every row
// that points at them still does. An industry an operator added (proposed) is never touched.
import type { Kysely } from "kysely";
import type { DB } from "../../../src/core/db/types";
import { FIELD_BRACKETS, FIELDS } from "./fields";
import { INDUSTRY_BRACKETS, INDUSTRIES } from "./industries";

export async function seedTaxonomy(d: Kysely<DB>): Promise<{ fields: number; industries: number }> {
  for (const [i, b] of FIELD_BRACKETS.entries()) {
    const row = { name: b.name, gloss: b.gloss, position: i, hue_solid: b.solid, hue_room: b.room, hue_deep: b.deep };
    await d.insertInto("field_brackets").values({ id: b.id, ...row }).onConflict((oc) => oc.column("id").doUpdateSet(row)).execute();
  }
  for (const [i, f] of FIELDS.entries()) {
    const row = { name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i, bracket_id: f.bracket, retired_to: f.retired ?? null };
    await d.insertInto("fields").values({ id: f.id, ...row, retired_at: f.retired ? new Date() : null })
      .onConflict((oc) => oc.column("id").doUpdateSet({ ...row, retired_at: f.retired ? (eb) => eb.fn.coalesce("fields.retired_at", eb.val(new Date())) : null })).execute();
  }
  for (const [i, b] of INDUSTRY_BRACKETS.entries()) {
    await d.insertInto("industry_brackets").values({ id: b.id, name: b.name, position: i }).onConflict((oc) => oc.column("id").doUpdateSet({ name: b.name, position: i })).execute();
  }
  for (const x of INDUSTRIES) {
    const row = { bracket_id: x.bracket, name: x.name, position: x.position, sic: x.sic, nace: x.nace, naics: x.naics, licence_kind: x.licence ?? null };
    await d.insertInto("industries").values({ id: x.id, ...row }).onConflict((oc) => oc.column("id").doUpdateSet(row)).execute();
  }
  return { fields: FIELDS.length, industries: INDUSTRIES.length };
}
