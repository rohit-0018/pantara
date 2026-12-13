// The company's own Search Console and GA4, read-only, for GEO's first-party outcome data (GEO spec §9.6, §26). A grant of its own on the
// sign-in OAuth client, apart from the person's Gmail connector: other scopes, another return address, and it belongs to the company.
// Plain fetch. Search Console's `scope: "generativeAi"` is Google's own AI Overviews and AI Mode performance (API, data from 2026-05-18).
import { Google, decodeIdToken, OAuth2RequestError } from "arctic";
import { shown } from "@/core/features";
import { env } from "../env";
import { identityFromClaims } from "./login";
import { GoogleAuthLost, type GoogleGrant, type GoogleTokens } from "./google";

export { GoogleAuthLost };
export const GOOGLE_DATA_SCOPES = ["openid", "email", "https://www.googleapis.com/auth/webmasters.readonly", "https://www.googleapis.com/auth/analytics.readonly"];
export const GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
export const GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";

export type GscSite = { url: string; level: string };
export type Ga4Property = { id: string; name: string; account: string };
export type GscDim = "date" | "page" | "country" | "device";
export type GscQuery = { start: string; end: string; dims: GscDim[]; scope: "generativeAi" | "overall" };
export type GscRow = { keys: string[]; clicks: number; impressions: number };
export type Ga4Query = { start: string; end: string; sourceRegex: string };
/** dims: date (YYYYMMDD), sessionSource, landingPage */
export type Ga4Row = { dims: [string, string, string]; sessions: number; keyEvents: number; revenue: number };
export type Ga4Out = { rows: Ga4Row[]; currency: string | null; capped: boolean };

/** Google said no for a reason other than the token: the API is off on the project (403 SERVICE_DISABLED), or no access to that site. */
export class GoogleDataRefused extends Error { constructor(msg: string, readonly status: number) { super(msg); } }

export interface GoogleDataPort {
  name: "google-data" | "fake";
  authUrl(state: string, verifier: string): URL;
  exchange(code: string, verifier: string): Promise<GoogleGrant>;
  refresh(refreshToken: string): Promise<GoogleTokens>;
  revoke(token: string): Promise<void>;
  sites(access: string): Promise<GscSite[]>;
  properties(access: string): Promise<Ga4Property[]>;
  /** every row of the query, page by page, up to `GSC_MAX_ROWS` */
  gsc(access: string, site: string, q: GscQuery): Promise<{ rows: GscRow[]; capped: boolean }>;
  ga4(access: string, property: string, q: Ga4Query): Promise<Ga4Out>;
}

export const GSC_MAX_ROWS = 100_000;
const GSC_PAGE = 25_000;
export const GA4_MAX_ROWS = 100_000;
const TIMEOUT = 30_000;
const GSC = "https://www.googleapis.com/webmasters/v3";
const ADMIN = "https://analyticsadmin.googleapis.com/v1beta";
const DATA = "https://analyticsdata.googleapis.com/v1beta";

export const googleDataRedirect = () => `${env().APP_URL.replace(/\/$/, "")}/api/connectors/google-data/callback`;

async function call<T>(access: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${access}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (res.status === 401) throw new GoogleAuthLost("google data: access token refused");
  if (!res.ok) {
    const e = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new GoogleDataRefused(`google data: ${res.status} on ${new URL(url).host}${e?.error?.message ? `: ${e.error.message.slice(0, 200)}` : ""}`, res.status);
  }
  return (await res.json()) as T;
}

type RawGsc = { rows?: { keys?: string[]; clicks?: number; impressions?: number }[] };
type RawGa4 = { rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[]; rowCount?: number; metadata?: { currencyCode?: string } };
const num = (v: string | number | undefined) => { const n = Number(v ?? 0); return Number.isFinite(n) && n > 0 ? n : 0; };

function real(clientId: string, secret: string): GoogleDataPort {
  const g = new Google(clientId, secret, googleDataRedirect());
  const tokens = (t: { accessToken(): string; hasRefreshToken(): boolean; refreshToken(): string; accessTokenExpiresAt(): Date; hasScopes(): boolean; scopes(): string[] }, refresh: string | null = null): GoogleTokens =>
    ({ access: t.accessToken(), refresh: t.hasRefreshToken() ? t.refreshToken() : refresh, expiresAt: t.accessTokenExpiresAt(), scopes: t.hasScopes() ? t.scopes() : [] });
  return {
    name: "google-data",
    authUrl(state, verifier) {
      const u = g.createAuthorizationURL(state, verifier, GOOGLE_DATA_SCOPES);
      u.searchParams.set("access_type", "offline");
      u.searchParams.set("prompt", "consent select_account"); // a refresh token on every connect: the daily sync runs with no one signed in
      return u;
    },
    async exchange(code, verifier) {
      const t = await g.validateAuthorizationCode(code, verifier);
      const id = identityFromClaims("google", decodeIdToken(t.idToken()) as Record<string, unknown>, clientId);
      if (!id.email) throw new Error("google data: no email in the id token");
      return { ...tokens(t), subject: id.subject, email: id.email, emailVerified: id.emailVerified };
    },
    async refresh(refreshToken) {
      try { return tokens(await g.refreshAccessToken(refreshToken), refreshToken); }
      catch (e) { if (e instanceof OAuth2RequestError && e.code === "invalid_grant") throw new GoogleAuthLost("google data: refresh refused"); throw e; }
    },
    async revoke(token) { await g.revokeToken(token); },
    async sites(access) {
      const r = await call<{ siteEntry?: { siteUrl?: string; permissionLevel?: string }[] }>(access, `${GSC}/sites`);
      return (r.siteEntry ?? []).filter((s) => s.siteUrl && s.permissionLevel !== "siteUnverifiedUser").map((s) => ({ url: s.siteUrl!, level: s.permissionLevel ?? "" }));
    },
    async properties(access) {
      const out: Ga4Property[] = [];
      let page: string | undefined;
      for (let i = 0; i < 20; i++) {
        const r = await call<{ accountSummaries?: { displayName?: string; propertySummaries?: { property?: string; displayName?: string }[] }[]; nextPageToken?: string }>(access, `${ADMIN}/accountSummaries?${new URLSearchParams({ pageSize: "200", ...(page ? { pageToken: page } : {}) })}`);
        for (const a of r.accountSummaries ?? []) for (const p of a.propertySummaries ?? []) if (p.property) out.push({ id: p.property, name: p.displayName ?? p.property, account: a.displayName ?? "" });
        if (!(page = r.nextPageToken)) break;
      }
      return out;
    },
    async gsc(access, site, q) {
      const rows: GscRow[] = [];
      for (let start = 0; start < GSC_MAX_ROWS; start += GSC_PAGE) {
        const r = await call<RawGsc>(access, `${GSC}/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
          { startDate: q.start, endDate: q.end, dimensions: q.dims, type: "web", scope: q.scope, rowLimit: GSC_PAGE, startRow: start });
        for (const x of r.rows ?? []) rows.push({ keys: x.keys ?? [], clicks: num(x.clicks), impressions: num(x.impressions) });
        if ((r.rows?.length ?? 0) < GSC_PAGE) return { rows, capped: false };
      }
      return { rows, capped: true };
    },
    async ga4(access, property, q) {
      const r = await call<RawGa4>(access, `${DATA}/${property}:runReport`, {
        dateRanges: [{ startDate: q.start, endDate: q.end }],
        dimensions: [{ name: "date" }, { name: "sessionSource" }, { name: "landingPage" }],
        metrics: [{ name: "sessions" }, { name: "keyEvents" }, { name: "totalRevenue" }],
        dimensionFilter: { filter: { fieldName: "sessionSource", stringFilter: { matchType: "PARTIAL_REGEXP", value: q.sourceRegex, caseSensitive: false } } },
        limit: String(GA4_MAX_ROWS),
      });
      const rows = (r.rows ?? []).map((x) => {
        const d = (x.dimensionValues ?? []).map((v) => v.value ?? ""); const m = x.metricValues ?? [];
        return { dims: [d[0] ?? "", d[1] ?? "", d[2] ?? ""] as [string, string, string], sessions: num(m[0]?.value), keyEvents: num(m[1]?.value), revenue: num(m[2]?.value) };
      });
      return { rows, currency: r.metadata?.currencyCode ?? null, capped: (r.rowCount ?? 0) > rows.length };
    },
  };
}

/** Tests and the local fake run: a site and a property with a few days of rows; `lost` makes Google refuse the refresh. */
export class FakeGoogleData implements GoogleDataPort {
  name = "fake" as const;
  lost = false;
  refused: number | null = null;
  revoked: string[] = [];
  refreshes = 0;
  scopes = GOOGLE_DATA_SCOPES;
  sitesList: GscSite[] = [{ url: "sc-domain:example.com", level: "siteOwner" }];
  props: Ga4Property[] = [{ id: "properties/123456", name: "example.com", account: "Example Ltd" }];
  gscRows: Record<"generativeAi" | "overall", GscRow[]> = {
    generativeAi: [
      { keys: ["2026-12-01", "https://example.com/pricing", "gbr", "DESKTOP"], clicks: 3, impressions: 120 },
      { keys: ["2026-12-02", "https://example.com/", "usa", "MOBILE"], clicks: 1, impressions: 80 },
    ],
    overall: [{ keys: ["2026-12-01"], clicks: 40, impressions: 2000 }, { keys: ["2026-12-02"], clicks: 30, impressions: 1800 }],
  };
  ga4Rows: Ga4Row[] = [
    { dims: ["20261201", "chatgpt.com", "/pricing"], sessions: 12, keyEvents: 2, revenue: 49 },
    { dims: ["20261202", "perplexity.ai", "/"], sessions: 5, keyEvents: 0, revenue: 0 },
    { dims: ["20261202", "news.example.org", "/"], sessions: 9, keyEvents: 0, revenue: 0 },
  ];
  asked: { gsc: GscQuery[]; ga4: Ga4Query[] } = { gsc: [], ga4: [] };
  constructor(private as: { email: string; subject: string } = { email: "owner@example.com", subject: "fake-data-subject" }) {}
  authUrl(state: string) { const u = new URL(googleDataRedirect()); u.searchParams.set("state", state); u.searchParams.set("code", "fake-code"); return u; }
  async exchange(code: string) {
    if (code !== "fake-code") throw new Error("fake google data: bad code");
    return { access: "fake-data-access-0", refresh: "fake-data-refresh", expiresAt: new Date(Date.now() + 3600_000), scopes: this.scopes, ...this.as };
  }
  async refresh(refreshToken: string) {
    if (this.lost || refreshToken !== "fake-data-refresh") throw new GoogleAuthLost("fake google data: refresh refused");
    this.refreshes++;
    return { access: `fake-data-access-${this.refreshes}`, refresh: refreshToken, expiresAt: new Date(Date.now() + 3600_000), scopes: this.scopes };
  }
  async revoke(token: string) { this.revoked.push(token); }
  private gate() { if (this.refused) throw new GoogleDataRefused(`fake google data: ${this.refused}`, this.refused); }
  async sites() { this.gate(); return this.sitesList; }
  async properties() { this.gate(); return this.props; }
  async gsc(_: string, __: string, q: GscQuery) { this.gate(); this.asked.gsc.push(q); return { rows: this.gscRows[q.scope], capped: false }; }
  async ga4(_: string, __: string, q: Ga4Query) {
    this.gate(); this.asked.ga4.push(q);
    const re = new RegExp(q.sourceRegex, "i");
    return { rows: this.ga4Rows.filter((r) => re.test(r.dims[1])), currency: "GBP", capped: false };
  }
}

let override: GoogleDataPort | null = null;
let localFake: FakeGoogleData | null = null;
/** Tests put a FakeGoogleData here. */
export function setGoogleDataPort(p: GoogleDataPort | null) { override = p; }

/** The port this host offers, or null: hidden until "first_party" is switched on (core/features.ts), and off without Google's client. */
export function googleDataPort(): GoogleDataPort | null {
  if (override) return override;
  if (!shown("first_party")) return null;
  return googleDataClient();
}
/** The client whether or not the feature is shown: only to revoke a grant made before it was hidden. */
export function googleDataClient(): GoogleDataPort | null {
  if (override) return override;
  const e = env();
  if (e.LOGIN_TEST_PROVIDER) return (localFake ??= new FakeGoogleData());
  return e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET ? real(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET) : null;
}
