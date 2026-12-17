// Keys for other AI tools (Checklist Part 5 item 75; design/55): a key is shown once when an owner makes it and kept only as its hash. A
// request with a key acts as the owner who made it, on the company it was made for, while that person still holds a seat there and the key
// is not revoked; anything else reads as no key at all.
import { randomBytes } from "node:crypto";
import { db } from "./db/client";
import { sha256 } from "./secret";
import { actorForSeat, type Actor } from "./session";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
export const KEY_START = "pan_";
/** A new key: "pan_" and 40 random letters and digits (about 230 bits). */
export function newApiKey(): { key: string; prefix: string; hash: string } {
  const key = KEY_START + Array.from(randomBytes(40), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return { key, prefix: key.slice(0, 12), hash: sha256(key) };
}

export type KeyActor = { keyId: string; mayPost: boolean; name: string; actor: Actor };

/** The key a request carries (Authorization: Bearer …), or null. Touches last_used_at at most once a minute. */
export async function actorForApiKey(header: string | null | undefined): Promise<KeyActor | null> {
  const m = /^Bearer\s+(pan_[A-Za-z0-9]{40})\s*$/.exec(header ?? "");
  if (!m) return null;
  const k = await db().selectFrom("api_keys").select(["id", "company_id", "person_id", "name", "may_post", "last_used_at"]).where("hash", "=", sha256(m[1]!)).where("revoked_at", "is", null).executeTakeFirst();
  if (!k) return null;
  const actor = await actorForSeat(k.person_id, k.company_id);
  if (!actor || actor.role !== "owner" || (actor.companyState !== "active" && actor.companyState !== "restricted")) return null;
  if (!k.last_used_at || Date.now() - new Date(k.last_used_at).getTime() > 60_000) await db().updateTable("api_keys").set({ last_used_at: new Date() }).where("id", "=", k.id).execute();
  return { keyId: k.id, mayPost: k.may_post, name: k.name, actor };
}
