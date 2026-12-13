// seo.connectGoogleData / chooseGoogleData / syncGoogleData / disconnectGoogleData — GEO spec §9.6 and §26: the company's own Search
// Console and GA4, read-only, as first-party outcome data beside the simulated AI answers. The company's, connected by someone who may
// edit the company; House only, as the rest of SEO & GEO (Pantara-Plans.pdf).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { enqueue } from "@/core/jobs";
import { planFor } from "@/core/plans";
import { encrypt, openSecret } from "@/core/secret";
import { seal, unseal } from "@/core/login-flow";
import type { Tx } from "@/core/db/client";
import { googleDataAccess, DATA_RECONNECT_SAYS } from "@/core/google-data-access";
import { googleDataPort, googleDataClient, GoogleAuthLost, GoogleDataRefused, GSC_SCOPE, GA4_SCOPE } from "@/core/ports/google-data";
import type { GoogleGrant } from "@/core/ports/google";

const GRANT_MS = 10 * 60_000;
type Sealed = Omit<GoogleGrant, "expiresAt"> & { expiresAt: number };
/** The callback hands the act Google's answer sealed, so the act trusts nothing a form could type (connectors.connectGoogle's rule). */
export const sealDataGrant = (g: GoogleGrant) => seal("google-data-grant", { ...g, expiresAt: +g.expiresAt }, GRANT_MS);
const openGrant = (blob: string) => unseal<"google-data-grant", Sealed>("google-data-grant", blob);
const OFF = "Search Console and Analytics are not set up on Pantara yet.";
const HREF = "/seo/ai?tab=first-party";

async function house(tx: Tx, companyId: string) {
  const plan = await planFor(tx, companyId);
  if (!plan.features.seo_scan) throw new Refused(`First-party data is part of House, with the rest of SEO & GEO. ${plan.name} does not include it; move to House on Plans.`, "plan", { href: "/premium#plan-house" });
}

export const connectGoogleData = defineAct({
  name: "seo.connectGoogleData",
  input: z.object({ grant: z.string().min(20).max(12_000) }),
  requires: "company",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await house(tx, co);
    const g = openGrant(input.grant);
    if (!g) throw new Refused("That took too long. Connect Google again.", "bad-ticket");
    // either box on Google's consent screen can be unticked; with neither there is nothing to read
    if (!g.scopes.includes(GSC_SCOPE) && !g.scopes.includes(GA4_SCOPE)) throw new Refused("Google did not give Pantara Search Console or Analytics. Connect again and leave at least one of the two boxes ticked.", "scopes");
    const prior = await tx.selectFrom("seo_google_links").select(["id", "email", "refresh_enc"]).where("company_id", "=", co).forUpdate().executeTakeFirst();
    const same = prior?.email.toLowerCase() === g.email.toLowerCase();
    const row = { person_id: actor.personId, email: g.email.slice(0, 320), scopes: g.scopes.join(" ").slice(0, 2000), access_enc: encrypt(g.access),
      refresh_enc: g.refresh ? encrypt(g.refresh) : same ? prior!.refresh_enc : null, expires_at: new Date(g.expiresAt), state: "live", updated_at: new Date(),
      // another Google account sees other sites: what was chosen, and read through it, goes
      ...(prior && !same ? { gsc_site: null, ga4_property: null, ga4_name: null, synced_at: null, sync_says: null } : {}) };
    if (prior) await tx.updateTable("seo_google_links").set(row).where("id", "=", prior.id).execute();
    else await tx.insertInto("seo_google_links").values({ id: uuidv7(), company_id: co, ...row }).execute();
    if (prior && !same) await tx.deleteFrom("seo_first_party").where("company_id", "=", co).execute();
    else if (prior) await enqueue("seo.firstPartySync", { companyId: co }, { tx }); // reconnected: read again now, not tomorrow
    await emit({ name: "seo.google_data_connected", subjectType: "company", subjectId: co, data: { again: !!prior, sameAccount: same } });
    return did(`Google connected as ${g.email}. Choose the Search Console site and the Analytics property to read.`, { href: HREF });
  },
});

export const chooseGoogleData = defineAct({
  name: "seo.chooseGoogleData",
  input: z.object({ site: z.string().max(500).nullable(), property: z.string().regex(/^properties\/\d{1,30}$/).nullable() }),
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await house(tx, co);
    const port = googleDataPort();
    if (!port) throw new Refused(OFF, "off");
    const access = await googleDataAccess(co);
    if (!access.ok) throw new Refused(access.why === "reconnect" ? DATA_RECONNECT_SAYS : "Connect Google first.", access.why === "reconnect" ? "reconnect" : "not-connected", { href: HREF });
    // only what this Google account can read: a form could send any site
    let names: { site: boolean; property: string | null };
    try {
      const [sites, props] = await Promise.all([input.site ? port.sites(access.token) : [], input.property ? port.properties(access.token) : []]);
      const p = input.property ? props.find((x) => x.id === input.property) : null;
      if (input.site && !sites.some((s) => s.url === input.site)) throw new Refused("That Search Console site is not one this Google account can read.", "input", { field: "site" });
      if (input.property && !p) throw new Refused("That Analytics property is not one this Google account can read.", "input", { field: "property" });
      names = { site: !!input.site, property: p?.name ?? null };
    } catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(DATA_RECONNECT_SAYS, "reconnect", { href: HREF });
      if (e instanceof GoogleDataRefused) throw new Refused("Google refused to list the sites and properties. The Search Console or Analytics API may not be switched on for Pantara yet.", "refused");
      throw e;
    }
    const link = await tx.selectFrom("seo_google_links").select(["id", "gsc_site", "ga4_property"]).where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!link) throw new Refused("Connect Google first.", "not-connected", { href: HREF });
    // what was read for a site or property no longer chosen goes with it
    const gone = [...(link.gsc_site !== input.site ? ["google_ai", "google_all"] : []), ...(link.ga4_property !== input.property ? ["ai_referral"] : [])];
    if (gone.length) await tx.deleteFrom("seo_first_party").where("company_id", "=", co).where("dataset", "in", gone).execute();
    await tx.updateTable("seo_google_links").set({ gsc_site: input.site, ga4_property: input.property, ga4_name: names.property?.slice(0, 200) ?? null, sync_says: null, updated_at: new Date() }).where("id", "=", link.id).execute();
    if (input.site || input.property) await enqueue("seo.firstPartySync", { companyId: co }, { tx });
    await emit({ name: "seo.google_data_chosen", subjectType: "company", subjectId: co, data: { site: names.site, property: !!input.property } });
    return did(input.site || input.property ? "Saved. Pantara reads Google now and again every day; the figures show in a minute or two." : "Saved. Nothing is read until a site or a property is chosen.", { href: HREF });
  },
});

export const syncGoogleData = defineAct({
  name: "seo.syncGoogleData",
  input: z.object({}),
  requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    await house(tx, co);
    if (!googleDataPort()) throw new Refused(OFF, "off");
    const link = await tx.selectFrom("seo_google_links").select(["id", "state", "gsc_site", "ga4_property", "synced_at"]).where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!link) throw new Refused("Connect Google first.", "not-connected", { href: HREF });
    if (link.state !== "live") throw new Refused(DATA_RECONNECT_SAYS, "reconnect", { href: HREF });
    if (!link.gsc_site && !link.ga4_property) throw new Refused("Choose a Search Console site or an Analytics property first.", "input");
    // Google's data moves once a day; a read every few minutes only spends the company's API quota
    if (link.synced_at && Date.now() - +link.synced_at < 15 * 60_000) throw new Refused("Read from Google less than 15 minutes ago. Google updates these figures about once a day.", "rate");
    await enqueue("seo.firstPartySync", { companyId: co }, { tx });
    await emit({ name: "seo.google_data_sync_asked", subjectType: "company", subjectId: co });
    return did("Reading Google again; the figures change in a minute or two.", { href: HREF });
  },
});

export const disconnectGoogleData = defineAct({
  name: "seo.disconnectGoogleData",
  input: z.object({}),
  requires: "company",
  async run({ actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!;
    const link = await tx.selectFrom("seo_google_links").select(["id", "access_enc", "refresh_enc"]).where("company_id", "=", co).forUpdate().executeTakeFirst();
    if (!link) throw new Refused("Google is not connected for first-party data.", "not-connected");
    await tx.deleteFrom("seo_first_party").where("company_id", "=", co).execute();
    await tx.deleteFrom("seo_google_links").where("id", "=", link.id).execute();
    await emit({ name: "seo.google_data_disconnected", subjectType: "company", subjectId: co });
    const token = openSecret(link.refresh_enc) ?? openSecret(link.access_enc);
    const port = googleDataPort() ?? googleDataClient(); // a grant made before the feature was hidden is revoked all the same
    if (token && port) void port.revoke(token).catch((e) => log.warn({ err: String(e) }, "google data revoke failed")); // the row is gone either way
    return did("Disconnected. Pantara deleted what it had read from Search Console and Analytics, and gave the access back to Google.", { href: HREF });
  },
});
