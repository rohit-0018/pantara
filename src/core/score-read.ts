// One score everywhere (Checklist 71: "today Home shows 0 and the project shows 76"). Every screen that prints a company's Trust Score reads
// it here: the one stored value records/score.ts wrote (companies.score), shown to this viewer as the company's score audience allows
// (core/visibility). Home, the project head, Settings and the record all print this number; none works one out of its own.
import { db } from "./db/client";
import { redactForViewer } from "./visibility";
import type { Actor } from "./session";

type Viewer = Pick<Actor, "personId" | "companyId" | "operator"> | null;

/** The score as this viewer may see it, or null when the company keeps it from them. `self` reads its own company's always. */
export async function trustScoreOf(companyId: string, viewer: Viewer | "self"): Promise<number | null> {
  const row = await db().selectFrom("companies").select(["id", "score"]).where("id", "=", companyId).executeTakeFirst();
  if (!row) return null;
  if (viewer === "self") return row.score;
  const [seen] = await redactForViewer(db(), viewer, [{ id: row.id, score: row.score }]);
  return seen?.score ?? null;
}
