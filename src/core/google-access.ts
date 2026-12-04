// A person's Google access token, refreshed in the kernel as sessions are (client chat 2026-12-02: Notion-style integrations).
import { tx } from "./db/client";
import { encrypt, openSecret } from "./secret";
import { log } from "./log";
import { googlePort, GoogleAuthLost } from "./ports/google";

export type Access = { ok: true; token: string; email: string } | { ok: false; why: "none" | "reconnect" | "off" };
const EARLY_MS = 60_000;

/** Refreshed under a row lock so two turns never refresh at once; a refused refresh sets `reconnect`. */
export async function googleAccess(personId: string, now = Date.now()): Promise<Access> {
  const port = googlePort();
  if (!port) return { ok: false, why: "off" };
  return tx(async (t) => {
    const c = await t.selectFrom("google_connections").select(["id", "email", "access_enc", "refresh_enc", "expires_at", "state"]).where("person_id", "=", personId).forUpdate().executeTakeFirst();
    if (!c) return { ok: false, why: "none" } as const;
    if (c.state !== "live") return { ok: false, why: "reconnect" } as const;
    const access = openSecret(c.access_enc);
    if (access && +c.expires_at - EARLY_MS > now) return { ok: true, token: access, email: c.email };
    const refresh = openSecret(c.refresh_enc);
    try {
      if (!refresh) throw new GoogleAuthLost("no refresh token");
      const n = await port.refresh(refresh);
      await t.updateTable("google_connections").set({ access_enc: encrypt(n.access), refresh_enc: encrypt(n.refresh ?? refresh), expires_at: n.expiresAt, updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: true, token: n.access, email: c.email };
    } catch (e) {
      if (!(e instanceof GoogleAuthLost)) throw e;
      log.info({ connection: c.id }, "google refresh refused; connection needs reconnect");
      await t.updateTable("google_connections").set({ state: "reconnect", updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: false, why: "reconnect" } as const;
    }
  });
}

/** Google refused the token in hand; a connection renewed since `since` is left alone. */
export async function markReconnect(personId: string, since: Date) {
  await tx((t) => t.updateTable("google_connections").set({ state: "reconnect", updated_at: new Date() }).where("person_id", "=", personId).where("updated_at", "<=", since).execute());
}

export const RECONNECT_SAYS = "Google stopped accepting Pantara's access to your account (it does this after 7 days while the app is in testing, or when access is removed). Reconnect Google to go on.";
