// A person's X access token, refreshed in the kernel as Google's is (client 2026-12-13). X's access token lasts two hours and every refresh
// hands a new refresh token, so the newest is always kept.
import { tx } from "./db/client";
import { encrypt, openSecret } from "./secret";
import { log } from "./log";
import { xPort, XAuthLost } from "./ports/x";

export type XAccess = { ok: true; token: string; xUserId: string; username: string } | { ok: false; why: "none" | "reconnect" | "off" };
const EARLY_MS = 60_000;

/** Refreshed under a row lock so two turns never refresh at once (the second would spend a refresh token X already rotated). */
export async function xAccess(personId: string, now = Date.now()): Promise<XAccess> {
  const port = xPort();
  if (!port) return { ok: false, why: "off" };
  return tx(async (t) => {
    const c = await t.selectFrom("x_connections").select(["id", "x_user_id", "username", "access_enc", "refresh_enc", "expires_at", "state"]).where("person_id", "=", personId).forUpdate().executeTakeFirst();
    if (!c) return { ok: false, why: "none" } as const;
    if (c.state !== "live") return { ok: false, why: "reconnect" } as const;
    const access = openSecret(c.access_enc);
    if (access && +c.expires_at - EARLY_MS > now) return { ok: true, token: access, xUserId: c.x_user_id, username: c.username };
    const refresh = openSecret(c.refresh_enc);
    try {
      if (!refresh) throw new XAuthLost("no refresh token");
      const n = await port.refresh(refresh);
      await t.updateTable("x_connections").set({ access_enc: encrypt(n.access), refresh_enc: encrypt(n.refresh ?? refresh), expires_at: n.expiresAt, updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: true, token: n.access, xUserId: c.x_user_id, username: c.username };
    } catch (e) {
      if (!(e instanceof XAuthLost)) throw e;
      log.info({ connection: c.id }, "x refresh refused; connection needs reconnect");
      await t.updateTable("x_connections").set({ state: "reconnect", updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: false, why: "reconnect" } as const;
    }
  });
}

/** X refused the token in hand; a connection renewed since `since` is left alone. */
export async function markXReconnect(personId: string, since: Date) {
  await tx((t) => t.updateTable("x_connections").set({ state: "reconnect", updated_at: new Date() }).where("person_id", "=", personId).where("updated_at", "<=", since).execute());
}

export const X_RECONNECT_SAYS = "X stopped accepting Pantara's access to your account (access was removed, or it went unused for months). Reconnect X to go on.";
