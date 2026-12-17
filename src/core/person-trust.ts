// One identity check and one trust score behind both of a person's cards (Checklist 78, design/58): the work card and the Pantara Life
// card read the same rows, so they can never say two different things. The score is the person's company's, as its own audience lets
// this viewer read it (core/visibility); the badges are the company's (the accredited raiser, the investor) and the person's identity check.
import { sql } from "kysely";
import { db } from "./db/client";
import type { Actor } from "./session";
import { redactForViewer } from "./visibility";
import { accreditedRaiserSql, investorBadgeSql } from "./trust";

export type PersonTrust = {
  identity: boolean;
  /** the company they act for on Pantara, the first they joined that is still theirs */ company: { id: string; name: string; handle: string } | null;
  score: number | null;
  badges: { identity: boolean; accreditedRaiser: boolean; investor: "silver" | "gold" | null };
};

export async function personTrustOf(personId: string, viewer: Pick<Actor, "personId" | "companyId" | "operator"> | null): Promise<PersonTrust> {
  const [id, co] = await Promise.all([
    db().selectFrom("identity_checks").select("id").where("person_id", "=", personId).where("kind", "=", "person").where("state", "=", "passed").executeTakeFirst(),
    db().selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.id", "c.name", "c.handle", "c.score", accreditedRaiserSql(sql.ref("c.id")).as("accredited"), investorBadgeSql(sql.ref("c.id")).as("investor")])
      .where("m.person_id", "=", personId).where("m.removed_at", "is", null).where("c.state", "in", ["active", "restricted"]).orderBy("m.created_at").limit(1).executeTakeFirst(),
  ]);
  const [seen] = co ? await redactForViewer(db(), viewer, [{ id: co.id, score: co.score }]) : [];
  return {
    identity: !!id,
    company: co ? { id: co.id, name: co.name, handle: co.handle } : null,
    score: seen?.score ?? null,
    badges: { identity: !!id, accreditedRaiser: !!co?.accredited, investor: (co?.investor ?? null) as "silver" | "gold" | null },
  };
}
