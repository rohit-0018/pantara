// The Studio's X (client 2026-12-13: "all connectors ... the Studio reads data from those and does everything as it does now"). A member
// connects their own X account with X's OAuth 2.0 and PKCE (docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code); every
// read is the X API v2 on their token, live, and nothing is kept. X charges Pantara per read and per post (pay-per-use), so reads are few.
import { Twitter, OAuth2RequestError } from "arctic";
import { shown } from "@/core/features";
import { env } from "../env";

export const X_SCOPES = ["tweet.read", "tweet.write", "users.read", "dm.read", "dm.write", "offline.access"];

export type XTokens = { access: string; refresh: string | null; expiresAt: Date; scopes: string[] };
export type XUser = { id: string; username: string; name: string };
export type XGrant = XTokens & XUser;
export type XPost = { id: string; text: string; at: string; author: string; authorName: string };
export type XDm = { id: string; text: string; at: string; fromId: string; from: string; conversation: string };
export type XWhich = "mentions" | "mine" | "home";

/** X refused the refresh token (revoked, or unused for six months): only a new consent helps. */
export class XAuthLost extends Error {}
/** X said no to one request (a limit, a closed DM, a post too long, credits spent): its words are the member's to read. */
export class XRefused extends Error {}

export interface XPort {
  name: "x" | "fake";
  authUrl(state: string, verifier: string): URL;
  exchange(code: string, verifier: string): Promise<XGrant>;
  refresh(refreshToken: string): Promise<XTokens>;
  revoke(token: string): Promise<void>;
  /** posts that mention the member, their own, or their home timeline, newest first */
  posts(access: string, me: string, which: XWhich, max: number): Promise<XPost[]>;
  /** X's recent search (the last 7 days), newest first */
  search(access: string, query: string, max: number): Promise<XPost[]>;
  post(access: string, id: string): Promise<XPost | null>;
  /** the member's direct messages, newest first; with one person when `withId` is given */
  dms(access: string, max: number, withId?: string): Promise<XDm[]>;
  user(access: string, username: string): Promise<XUser | null>;
  publish(access: string, text: string, replyTo?: string): Promise<{ id: string }>;
  dm(access: string, toId: string, text: string): Promise<{ id: string }>;
}

export const xRedirect = () => `${env().APP_URL.replace(/\/$/, "")}/api/connectors/x/callback`;
const API = "https://api.x.com/2";
const TIMEOUT_MS = 15_000;
const POST_FIELDS = "tweet.fields=created_at,author_id&expansions=author_id&user.fields=username,name";
const DM_FIELDS = "dm_event.fields=created_at,sender_id,text,dm_conversation_id&expansions=sender_id&user.fields=username,name&event_types=MessageCreate";

type Users = { users?: { id: string; username: string; name: string }[] };
type PostsOut = { data?: { id: string; text: string; created_at?: string; author_id?: string }[]; includes?: Users };
type DmsOut = { data?: { id: string; text?: string; created_at?: string; sender_id?: string; dm_conversation_id?: string }[]; includes?: Users };

function postsOf(o: PostsOut): XPost[] {
  const who = new Map((o.includes?.users ?? []).map((u) => [u.id, u]));
  return (o.data ?? []).map((p) => ({ id: p.id, text: p.text, at: p.created_at ?? "", author: who.get(p.author_id ?? "")?.username ?? "", authorName: who.get(p.author_id ?? "")?.name ?? "" }));
}
function dmsOf(o: DmsOut): XDm[] {
  const who = new Map((o.includes?.users ?? []).map((u) => [u.id, u]));
  return (o.data ?? []).map((d) => ({ id: d.id, text: d.text ?? "", at: d.created_at ?? "", fromId: d.sender_id ?? "", from: who.get(d.sender_id ?? "")?.username ?? "", conversation: d.dm_conversation_id ?? "" }));
}

async function call<T>(access: string, path: string, init?: { method: "POST"; body: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, { method: init?.method ?? "GET", headers: { authorization: `Bearer ${access}`, ...(init && { "content-type": "application/json" }) },
    ...(init && { body: JSON.stringify(init.body) }), signal: AbortSignal.timeout(TIMEOUT_MS) });
  const out = (await res.json().catch(() => null)) as (T & { detail?: string; title?: string; errors?: { message?: string; detail?: string }[] }) | null;
  if (res.status === 401) throw new XAuthLost("x: token refused");
  if (res.status === 429) throw new XRefused("X's limit for now is reached. Try again in a few minutes.");
  if (res.status >= 400 && res.status < 500) throw new XRefused(String(out?.detail ?? out?.errors?.[0]?.detail ?? out?.errors?.[0]?.message ?? out?.title ?? "X refused it.").slice(0, 300));
  if (!res.ok || !out) throw new Error(`x ${res.status}`);
  return out;
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));

function real(clientId: string, secret: string): XPort {
  const x = new Twitter(clientId, secret, xRedirect());
  const tokens = (t: { accessToken(): string; hasRefreshToken(): boolean; refreshToken(): string; accessTokenExpiresAt(): Date; hasScopes(): boolean; scopes(): string[] }, refresh: string | null = null): XTokens =>
    ({ access: t.accessToken(), refresh: t.hasRefreshToken() ? t.refreshToken() : refresh, expiresAt: t.accessTokenExpiresAt(), scopes: t.hasScopes() ? t.scopes() : [] });
  const me = async (access: string) => (await call<{ data: XUser }>(access, "/users/me")).data;
  return {
    name: "x",
    authUrl: (state, verifier) => x.createAuthorizationURL(state, verifier, X_SCOPES),
    async exchange(code, verifier) {
      const t = tokens(await x.validateAuthorizationCode(code, verifier));
      const u = await me(t.access);
      return { ...t, id: u.id, username: u.username, name: u.name };
    },
    async refresh(refreshToken) {
      try { return tokens(await x.refreshAccessToken(refreshToken), refreshToken); }
      catch (e) { if (e instanceof OAuth2RequestError && (e.code === "invalid_grant" || e.code === "invalid_request")) throw new XAuthLost("x: refresh refused"); throw e; }
    },
    async revoke(token) { await x.revokeToken(token); },
    async posts(access, id, which, max) {
      // X takes 5 to 100 for a user's posts and mentions, 1 to 100 for the home timeline; ask for what X allows, return what was asked
      const path = which === "home" ? `/users/${id}/timelines/reverse_chronological?max_results=${clamp(max, 1, 100)}`
        : `/users/${id}/${which === "mine" ? "tweets" : "mentions"}?max_results=${clamp(max, 5, 100)}`;
      return postsOf(await call<PostsOut>(access, `${path}&${POST_FIELDS}`)).slice(0, max);
    },
    async search(access, query, max) {
      return postsOf(await call<PostsOut>(access, `/tweets/search/recent?${new URLSearchParams({ query, max_results: String(clamp(max, 10, 100)) })}&${POST_FIELDS}`)).slice(0, max);
    },
    async post(access, id) {
      try { const o = await call<{ data?: NonNullable<PostsOut["data"]>[number]; includes?: Users }>(access, `/tweets/${encodeURIComponent(id)}?${POST_FIELDS}`); return postsOf({ data: o.data ? [o.data] : [], includes: o.includes })[0] ?? null; }
      catch (e) { if (e instanceof XRefused) return null; throw e; }
    },
    async dms(access, max, withId) {
      const path = withId ? `/dm_conversations/with/${withId}/dm_events` : "/dm_events";
      return dmsOf(await call<DmsOut>(access, `${path}?max_results=${clamp(max, 1, 100)}&${DM_FIELDS}`)).slice(0, max);
    },
    async user(access, username) {
      try { return (await call<{ data?: XUser }>(access, `/users/by/username/${encodeURIComponent(username)}`)).data ?? null; }
      catch (e) { if (e instanceof XRefused) return null; throw e; }
    },
    async publish(access, text, replyTo) {
      return (await call<{ data: { id: string } }>(access, "/tweets", { method: "POST", body: { text, ...(replyTo && { reply: { in_reply_to_tweet_id: replyTo } }) } })).data;
    },
    async dm(access, toId, text) {
      const o = await call<{ data: { dm_event_id: string } }>(access, `/dm_conversations/with/${toId}/messages`, { method: "POST", body: { text } });
      return { id: o.data.dm_event_id };
    },
  };
}

/** Tests' X: canned posts and messages, what was published and sent, a lost token or a refusal on demand. Never the network (GUIDELINES §5). */
export class FakeX implements XPort {
  name = "fake" as const;
  as: XUser = { id: "4242", username: "harbormint", name: "Harbor Mint" };
  scopes = X_SCOPES;
  lost = false;
  refuse: string | null = null;
  refreshes = 0;
  feed: XPost[] = [{ id: "1001", text: "@harbormint is the audit ready?", at: "2026-12-12T10:00:00Z", author: "kestrel", authorName: "Kestrel Audits" }];
  inbox: XDm[] = [{ id: "9001", text: "Can we talk about the audit?", at: "2026-12-12T09:00:00Z", fromId: "777", from: "kestrel", conversation: "777-4242" }];
  people: XUser[] = [{ id: "777", username: "kestrel", name: "Kestrel Audits" }];
  published: { text: string; replyTo?: string }[] = [];
  sent: { toId: string; text: string }[] = [];
  asked: string[] = [];
  private next = 5000;
  private check(access: string) { if (this.lost || !access.startsWith("fake-x-access")) throw new XAuthLost("fake x: token refused"); if (this.refuse) throw new XRefused(this.refuse); }
  authUrl(state: string) { const u = new URL(xRedirect()); u.searchParams.set("state", state); u.searchParams.set("code", "fake-code"); return u; }
  async exchange(code: string) {
    if (code !== "fake-code") throw new Error("fake x: bad code");
    return { access: "fake-x-access-0", refresh: "fake-x-refresh", expiresAt: new Date(Date.now() + 7200_000), scopes: this.scopes, ...this.as };
  }
  async refresh(refreshToken: string) {
    if (this.lost || refreshToken !== "fake-x-refresh") throw new XAuthLost("fake x: refresh refused");
    this.refreshes++;
    return { access: `fake-x-access-${this.refreshes}`, refresh: refreshToken, expiresAt: new Date(Date.now() + 7200_000), scopes: this.scopes };
  }
  async revoke() {}
  async posts(access: string, _me: string, which: XWhich, max: number) { this.check(access); this.asked.push(which); return this.feed.slice(0, max); }
  async search(access: string, query: string, max: number) { this.check(access); this.asked.push(`search:${query}`); return this.feed.slice(0, max); }
  async post(access: string, id: string) { this.check(access); return this.feed.find((p) => p.id === id) ?? null; }
  async dms(access: string, max: number, withId?: string) { this.check(access); this.asked.push(`dms:${withId ?? ""}`); return this.inbox.filter((d) => !withId || d.fromId === withId).slice(0, max); }
  async user(access: string, username: string) { this.check(access); return this.people.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null; }
  async publish(access: string, text: string, replyTo?: string) { this.check(access); this.published.push({ text, ...(replyTo && { replyTo }) }); return { id: String(this.next++) }; }
  async dm(access: string, toId: string, text: string) { this.check(access); this.sent.push({ toId, text }); return { id: String(this.next++) }; }
}

let override: XPort | null = null;
/** Tests put a FakeX here. */
export function setXPort(p: XPort | null) { override = p; }

/** The connector this host offers, or null: hidden until "x" is on (core/features.ts), and only with its OAuth 2.0 client set. */
export function xPort(): XPort | null {
  if (override) return override;
  return shown("x") ? xClient() : null;
}

/** The client whether or not the connector is shown: a grant made before it was hidden is still revoked on disconnect. */
export function xClient(): XPort | null {
  if (override) return override;
  const e = env();
  return e.X_CLIENT_ID && e.X_CLIENT_SECRET ? real(e.X_CLIENT_ID, e.X_CLIENT_SECRET) : null;
}
