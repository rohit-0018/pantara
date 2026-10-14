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
