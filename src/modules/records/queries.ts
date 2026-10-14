// The record read (SPEC §How a record looks · 1, 9, U4). Week 1: identity and fields; deliveries and the score breakdown arrive with jobs.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";

export type RecordView = {
  company: { id: string; handle: string; name: string; kind: string; trade: string | null; location: string | null; size: string | null; description: string | null; score: number; state: string; created_at: Date; demo: boolean; in_directory: boolean };
  fields: { id: string; name: string; hue_room: string; hue_deep: string; kind: string }[];
  people: number;
  viewerIsMember: boolean;
  redirectedFrom: string | null;
};

/** null means "not found for this viewer": the address stays unknown to outsiders. */
export async function recordFor(handle: string, viewer: Actor | null): Promise<RecordView | null> {
  let company = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirst();
  let redirectedFrom: string | null = null;
  if (!company) {
    const h = await db().selectFrom("handle_history").select("company_id").where("old_handle", "=", handle).executeTakeFirst();
    if (!h) return null;
    company = await db().selectFrom("companies").selectAll().where("id", "=", h.company_id).executeTakeFirstOrThrow();
    redirectedFrom = handle;
  }
  const member = viewer ? await db().selectFrom("memberships").select("id").where("company_id", "=", company.id).where("person_id", "=", viewer.personId).where("removed_at", "is", null).executeTakeFirst() : undefined;
  const viewerIsMember = !!member || !!viewer?.operator;
  const visible = viewerIsMember || (company.state === "active" && (company.in_directory || !!viewer));
  if (!visible) return null;
  const fields = await db().selectFrom("company_fields as cf").innerJoin("fields as f", "f.id", "cf.field_id")
    .select(["f.id", "f.name", "f.hue_room", "f.hue_deep", "cf.kind"]).where("cf.company_id", "=", company.id).orderBy("f.position").execute();
  const people = await db().selectFrom("memberships").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", company.id).where("removed_at", "is", null).executeTakeFirst();
  return {
    company: { id: company.id, handle: company.handle, name: company.name, kind: company.kind, trade: company.trade, location: company.location, size: company.size, description: company.description, score: company.score, state: company.state, created_at: company.created_at, demo: company.demo, in_directory: company.in_directory },
    fields, people: Number(people?.n ?? 0), viewerIsMember, redirectedFrom,
  };
}
