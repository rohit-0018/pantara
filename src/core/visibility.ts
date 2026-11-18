// THE resolver: may this viewer see this field of this company's record (SPEC §How a record looks · U2, U6; design/03).
import type { Kysely } from "kysely";
import type { DB } from "./db/types";
import type { Actor } from "./session";

export type ViewerKind = "public" | "member" | "counterparty" | "self" | "operator";
export type Audience = "public" | "members" | "counterparties" | "nobody";

/** Fields the platform computed: shown to everyone the record is shown to, never hideable (U6). */
export const COMPUTED_FIELDS = ["deliveries", "concentration", "since", "people"] as const;
/** Fields a company may hide per audience. */
export const HIDEABLE_FIELDS = ["trade", "location", "size", "description", "headline", "summary", "fields", "documents", "licences", "social", "personal_profile", "vouches", "logo", "photo"] as const;
export type RecordField = (typeof HIDEABLE_FIELDS)[number] | (typeof COMPUTED_FIELDS)[number] | "score";

/** An audience and a field in words, for replies and labels: never the stored code ("personal_profile", "public") (walkthrough B4, B7). */
const AUDIENCE_WORDS: Record<Audience, string> = { public: "everyone", members: "Pantara members", counterparties: "companies you have worked with", nobody: "nobody but you" };
export function audienceWords(a: string): string { return AUDIENCE_WORDS[a as Audience] ?? a; }
/** The audiences as a choice reads them, first letter up (a lowercase "everyone" read as a code, 2026-10-23). */
export const AUDIENCE_CHOICES: { value: Audience; label: string }[] = [
  { value: "public", label: "Everyone" }, { value: "members", label: "Pantara members" }, { value: "counterparties", label: "Companies you have worked with" }, { value: "nobody", label: "Only your company" },
];
const FIELD_WORDS: Record<string, string> = { summary: "Short summary", fields: "Fields worked in", social: "Social links", personal_profile: "Personal profiles" };
export function fieldWords(f: string): string { const w = FIELD_WORDS[f] ?? f.replaceAll("_", " "); return w.charAt(0).toUpperCase() + w.slice(1); }

const RANK: Record<ViewerKind, number> = { public: 0, member: 1, counterparty: 2, self: 3, operator: 3 };
const NEEDS: Record<Audience, number> = { public: 0, members: 1, counterparties: 2, nobody: 4 };

/** Who the viewer is to this company. `previewAs` only ever lowers privileges (U3). */
export async function viewerKindFor(q: Kysely<DB>, viewer: Actor | null, companyId: string, previewAs?: ViewerKind | null): Promise<ViewerKind> {
  let kind: ViewerKind = "public";
  if (viewer) {
    if (viewer.operator) kind = "operator";
    else {
      const member = await q.selectFrom("memberships").select("id").where("person_id", "=", viewer.personId).where("company_id", "=", companyId).where("removed_at", "is", null).executeTakeFirst();
      if (member) kind = "self";
      else if (viewer.companyId) {
        const worked = await q.selectFrom("jobs").select("id").where("state", "in", ["confirmed", "paid"])
          .where((eb) => eb.or([eb.and([eb("company_id", "=", companyId), eb("holder_company_id", "=", viewer.companyId!)]), eb.and([eb("company_id", "=", viewer.companyId!), eb("holder_company_id", "=", companyId)])])).executeTakeFirst();
        kind = worked ? "counterparty" : "member";
      } else kind = "member";
    }
  }
  if (previewAs && (kind === "self" || kind === "operator") && RANK[previewAs] < RANK[kind]) return previewAs;
  return kind;
}

export type VisibilityMap = Record<string, Audience>;

export async function visibilityOf(q: Kysely<DB>, companyId: string): Promise<VisibilityMap> {
  const rows = await q.selectFrom("record_visibility").select(["field", "audience"]).where("company_id", "=", companyId).execute();
  return Object.fromEntries(rows.map((r) => [r.field, r.audience as Audience]));
}

/** The one rule. Computed fields are exempt; self and operator see everything; the score follows its own audience. */
export function visible(kind: ViewerKind, field: RecordField, map: VisibilityMap, scoreAudience: Audience = "public"): boolean {
  if (kind === "self" || kind === "operator") return true;
  if ((COMPUTED_FIELDS as readonly string[]).includes(field)) return true;
  if (field === "score") return RANK[kind] >= NEEDS[scoreAudience];
  const audience = map[field] ?? "public";
  return RANK[kind] >= NEEDS[audience];
}

export const REDACTABLE = ["trade", "location", "size", "description", "headline", "summary", "fields", "logo"] as const;
type Redactable = { id: string; score?: number | null } & Partial<Record<(typeof REDACTABLE)[number], unknown>>;

/** The same rule as the record, applied to a list: each row loses what its company hides from this viewer (SPEC §How a record looks · 5, U2).
 *  One query for the viewer's memberships, one for their counterparties, one for the maps, one for score audiences; never one per row. */
export async function redactForViewer<T extends Redactable>(q: Kysely<DB>, viewer: Pick<Actor, "personId" | "companyId" | "operator"> | null, rows: T[]): Promise<(T & { hidden: string[] })[]> {
  if (rows.length === 0) return [];
  if (viewer?.operator) return rows.map((r) => ({ ...r, hidden: [] }));
  const ids = rows.map((r) => r.id);
  const [mine, worked, maps, audiences] = await Promise.all([
    viewer ? q.selectFrom("memberships").select("company_id").where("person_id", "=", viewer.personId).where("removed_at", "is", null).where("company_id", "in", ids).execute() : [],
    viewer?.companyId ? q.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("state", "in", ["confirmed", "paid"])
      .where((eb) => eb.or([eb("company_id", "=", viewer.companyId!), eb("holder_company_id", "=", viewer.companyId!)])).execute() : [],
    q.selectFrom("record_visibility").select(["company_id", "field", "audience"]).where("company_id", "in", ids).execute(),
    q.selectFrom("companies").select(["id", "score_audience"]).where("id", "in", ids).execute(),
  ]);
  const self = new Set(mine.map((m) => m.company_id));
  const counterparties = new Set(worked.flatMap((j) => [j.company_id, j.holder_company_id]).filter((x): x is string => !!x && x !== viewer?.companyId));
  const mapOf = new Map<string, VisibilityMap>();
  for (const m of maps) mapOf.set(m.company_id, { ...(mapOf.get(m.company_id) ?? {}), [m.field]: m.audience as Audience });
  const audienceOf = new Map(audiences.map((a) => [a.id, a.score_audience as Audience]));
  return rows.map((r) => {
    const kind: ViewerKind = self.has(r.id) ? "self" : counterparties.has(r.id) ? "counterparty" : viewer ? "member" : "public";
    const map = mapOf.get(r.id) ?? {};
    const hidden: string[] = [];
    const out = { ...r } as T & { hidden: string[] };
    for (const f of REDACTABLE) {
      if (!(f in r)) continue;
      if (!visible(kind, f, map)) { (out as Record<string, unknown>)[f] = Array.isArray(r[f]) ? [] : null; hidden.push(f); }
    }
    if ("score" in r && !visible(kind, "score", map, audienceOf.get(r.id) ?? "public")) { (out as Record<string, unknown>).score = null; hidden.push("score"); }
    out.hidden = hidden;
    return out;
  });
}
