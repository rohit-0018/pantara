// A company's Google read token for GEO's first-party data, refreshed in the kernel as the Gmail connector's is (core/google-access.ts).
import { tx } from "./db/client";
import { encrypt, openSecret } from "./secret";
import { log } from "./log";
import { googleDataPort, GoogleAuthLost } from "./ports/google-data";

export type DataAccess = { ok: true; token: string; email: string } | { ok: false; why: "none" | "reconnect" | "off" };
const EARLY_MS = 60_000;

/** Refreshed under a row lock so a sync and a member's press never refresh at once; a refused refresh sets `reconnect`. */
export async function googleDataAccess(companyId: string, now = Date.now()): Promise<DataAccess> {
  const port = googleDataPort();
  if (!port) return { ok: false, why: "off" };
  return tx(async (t) => {
    const c = await t.selectFrom("seo_google_links").select(["id", "email", "access_enc", "refresh_enc", "expires_at", "state"]).where("company_id", "=", companyId).forUpdate().executeTakeFirst();
    if (!c) return { ok: false, why: "none" } as const;
    if (c.state !== "live") return { ok: false, why: "reconnect" } as const;
    const access = openSecret(c.access_enc);
    if (access && +c.expires_at - EARLY_MS > now) return { ok: true, token: access, email: c.email };
    const refresh = openSecret(c.refresh_enc);
    try {
      if (!refresh) throw new GoogleAuthLost("no refresh token");
      const n = await port.refresh(refresh);
      await t.updateTable("seo_google_links").set({ access_enc: encrypt(n.access), refresh_enc: encrypt(n.refresh ?? refresh), expires_at: n.expiresAt, updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: true, token: n.access, email: c.email };
    } catch (e) {
      if (!(e instanceof GoogleAuthLost)) throw e;
      log.info({ link: c.id }, "google data refresh refused; link needs reconnect");
      await t.updateTable("seo_google_links").set({ state: "reconnect", updated_at: new Date() }).where("id", "=", c.id).execute();
      return { ok: false, why: "reconnect" } as const;
    }
  });
}

/** Google refused the token in hand; a link renewed since `since` is left alone. */
export async function markDataReconnect(companyId: string, since: Date) {
  await tx((t) => t.updateTable("seo_google_links").set({ state: "reconnect", updated_at: new Date() }).where("company_id", "=", companyId).where("updated_at", "<=", since).execute());
}

export const DATA_RECONNECT_SAYS = "Google stopped accepting Pantara's access to Search Console and Analytics (it does this after 7 days while the app is in testing, or when access is removed). Connect Google again to go on.";
