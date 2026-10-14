// Who may read a stored file (design/07 §Files). Keys never leave the server.
import { db } from "./db/client";
import type { Actor } from "./session";

export async function fileForViewer(id: string, actor: Actor | null) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const file = await db().selectFrom("files").selectAll().where("id", "=", id).executeTakeFirst();
  if (!file) return null;
  const mine = !!actor && (file.owner_person_id === actor.personId || (file.owner_company_id !== null && file.owner_company_id === actor.companyId));
  const isPublicImage = file.kind === "logo" || file.kind === "photo";
  return mine || isPublicImage ? file : null;
}
