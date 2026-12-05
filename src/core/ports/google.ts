// The person's own Gmail for the Studio, on the sign-in OAuth client; plain fetch (client chat 2026-12-02: Notion-style integrations).
import { randomUUID } from "node:crypto";
import { Google, decodeIdToken, OAuth2RequestError } from "arctic";
import { env } from "../env";
import { identityFromClaims } from "./login";

export const GOOGLE_SCOPES = ["openid", "email", "https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/drive.file"];

export type GoogleTokens = { access: string; refresh: string | null; expiresAt: Date; scopes: string[] };
export type GoogleGrant = GoogleTokens & { subject: string; email: string; emailVerified?: boolean };
export type MailHead = { id: string; from: string; subject: string; date: string; snippet: string };
export type MailBody = MailHead & { to: string; text: string };
export type DriveFile = { id: string; name: string; link: string };
export type DriveUpload = { name: string; mime: string; body: Buffer; as?: string };
export type DocRun = { text: string; bold?: true; italic?: true; link?: string };
/** A paragraph as the Studio's panel draws it: its style, its list place, its runs. */
export type DocBlock = { style: "title" | "h1" | "h2" | "h3" | "p"; list?: { ordered: boolean; level: number }; runs: DocRun[] };
export type DocText = { text: string; revision: string; headings: { text: string; start: number; end: number }[]; blocks: DocBlock[] };
export type DocEdit = { replace: { find: string; with: string } } | { append: string } | { heading: { start: number; end: number; to: string; revision: string } };

/** Google refused the refresh token (revoked, or a Testing-mode app's seven days ran out): only a new consent helps. */
export class GoogleAuthLost extends Error {}

export interface GooglePort {
  name: "google" | "fake";
  authUrl(state: string, verifier: string): URL;
  exchange(code: string, verifier: string): Promise<GoogleGrant>;
  refresh(refreshToken: string): Promise<GoogleTokens>;
  revoke(token: string): Promise<void>;
  search(access: string, q: string, max: number): Promise<MailHead[]>;
  read(access: string, id: string): Promise<MailBody | null>;
  send(access: string, raw: string): Promise<{ id: string }>;
  /** drive.file sees only what Pantara made, so the folder is found by its appProperties. */
  folder(access: string): Promise<string>;
  upload(access: string, folderId: string, f: DriveUpload): Promise<DriveFile>;
  share(access: string, fileId: string, email: string): Promise<void>;
  docRead(access: string, docId: string): Promise<DocText | null>;
  /** The first sheet's values, at most 200 rows by 26 columns. */
  sheetRead(access: string, sheetId: string): Promise<string[][] | null>;
  /** How many places changed. */
  docEdit(access: string, docId: string, e: DocEdit): Promise<number>;
}

export const connectorRedirect = () => `${env().APP_URL.replace(/\/$/, "")}/api/connectors/google/callback`;
const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";
const DRIVE = "https://www.googleapis.com/drive/v3/files";
const FOLDER = "application/vnd.google-apps.folder";
const DOCS = "https://docs.googleapis.com/v1/documents";
const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets";
type TextStyle = { bold?: boolean; italic?: boolean; link?: { url?: string } };
export type DocsBody = { revisionId?: string; lists?: Record<string, { listProperties?: { nestingLevels?: { glyphType?: string }[] } }>; body?: { content?: { endIndex?: number; paragraph?: { paragraphStyle?: { namedStyleType?: string }; bullet?: { listId?: string; nestingLevel?: number }; elements?: { startIndex?: number; endIndex?: number; textRun?: { content?: string; textStyle?: TextStyle } }[] } }[] } };

const STYLE: Record<string, DocBlock["style"]> = { TITLE: "title", HEADING_1: "h1", HEADING_2: "h2", HEADING_3: "h3", HEADING_4: "h3", HEADING_5: "h3", HEADING_6: "h3" };
const safeLink = (u: string | undefined) => (u && /^(https?:|mailto:)/i.test(u) ? u : undefined);
/** The Docs API's body as blocks; a numbered list is one whose level has a glyph type (bullets carry a symbol instead). */
export function docBlocks(d: DocsBody): DocBlock[] {
  const out: DocBlock[] = [];
  for (const c of d.body?.content ?? []) {
    const p = c.paragraph;
    if (!p) continue;
    const runs = (p.elements ?? []).flatMap((e) => {
      const t = (e.textRun?.content ?? "").replace(/\n$/, "");
      if (!t) return [];
      const st = e.textRun?.textStyle ?? {}; const link = safeLink(st.link?.url);
      return [{ text: t, ...(st.bold && { bold: true as const }), ...(st.italic && { italic: true as const }), ...(link && { link }) }];
    });
    const b = p.bullet;
    const glyph = b?.listId ? d.lists?.[b.listId]?.listProperties?.nestingLevels?.[b.nestingLevel ?? 0]?.glyphType : undefined;
    out.push({ style: STYLE[p.paragraphStyle?.namedStyleType ?? ""] ?? "p", ...(b && { list: { ordered: !!glyph && glyph !== "GLYPH_TYPE_UNSPECIFIED", level: b.nestingLevel ?? 0 } }), runs });
  }
  return out;
}
const TIMEOUT = 15_000;
const json = { "content-type": "application/json" };

async function call<T>(access: string, url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...init.headers, authorization: `Bearer ${access}` }, signal: AbortSignal.timeout(TIMEOUT) });
  if (res.status === 401) throw new GoogleAuthLost("google: access token refused");
  if (!res.ok) throw Object.assign(new Error(`google: ${res.status} on ${new URL(url).pathname}`), { status: res.status });
  return (await res.json()) as T;
}

type Header = { name: string; value: string };
type Payload = { mimeType?: string; headers?: Header[]; body?: { data?: string }; parts?: Payload[] };
type GmailMessage = { id: string; snippet?: string; internalDate?: string; payload?: Payload };
const header = (p: Payload | undefined, n: string) => p?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? "";
const b64 = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
const stripHtml = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** The message's plain text: its text/plain part, else its HTML with the tags taken out. */
export function textOf(p: Payload | undefined): string {
  const all: Payload[] = [];
  const walk = (x: Payload | undefined) => { if (!x) return; all.push(x); x.parts?.forEach(walk); };
  walk(p);
  const plain = all.find((x) => x.mimeType === "text/plain" && x.body?.data);
  if (plain) return b64(plain.body!.data!);
  const html = all.find((x) => x.mimeType === "text/html" && x.body?.data);
  return html ? stripHtml(b64(html.body!.data!)) : "";
}
const head = (m: GmailMessage): MailHead => ({ id: m.id, from: header(m.payload, "from"), subject: header(m.payload, "subject"), date: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : header(m.payload, "date"), snippet: m.snippet ?? "" });

function real(clientId: string, secret: string): GooglePort {
  const g = new Google(clientId, secret, connectorRedirect());
  const tokens = (t: { accessToken(): string; hasRefreshToken(): boolean; refreshToken(): string; accessTokenExpiresAt(): Date; hasScopes(): boolean; scopes(): string[] }, refresh: string | null = null): GoogleTokens =>
    ({ access: t.accessToken(), refresh: t.hasRefreshToken() ? t.refreshToken() : refresh, expiresAt: t.accessTokenExpiresAt(), scopes: t.hasScopes() ? t.scopes() : [] });
  return {
    name: "google",
    authUrl(state, verifier) {
      const u = g.createAuthorizationURL(state, verifier, GOOGLE_SCOPES);
      u.searchParams.set("access_type", "offline");
      u.searchParams.set("prompt", "consent select_account"); // consent again, so Google hands a refresh token on every connect
      u.searchParams.set("include_granted_scopes", "true");
      return u;
    },
    async exchange(code, verifier) {
      const t = await g.validateAuthorizationCode(code, verifier);
      const id = identityFromClaims("google", decodeIdToken(t.idToken()) as Record<string, unknown>, clientId);
      if (!id.email) throw new Error("google: no email in the id token");
      return { ...tokens(t), subject: id.subject, email: id.email, emailVerified: id.emailVerified };
    },
    async refresh(refreshToken) {
      try { return tokens(await g.refreshAccessToken(refreshToken), refreshToken); }
      catch (e) { if (e instanceof OAuth2RequestError && e.code === "invalid_grant") throw new GoogleAuthLost("google: refresh refused"); throw e; }
    },
    async revoke(token) { await g.revokeToken(token); },
    async search(access, q, max) {
      const list = await call<{ messages?: { id: string }[] }>(access, `${GMAIL}/messages?${new URLSearchParams({ q, maxResults: String(max) })}`);
      const meta = "format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date";
      return Promise.all((list.messages ?? []).map(async (m) => head(await call<GmailMessage>(access, `${GMAIL}/messages/${encodeURIComponent(m.id)}?${meta}`))));
    },
    async read(access, id) {
      const m = await call<GmailMessage>(access, `${GMAIL}/messages/${encodeURIComponent(id)}?format=full`).catch((e) => { if ((e as { status?: number }).status === 404) return null; throw e; });
      return m ? { ...head(m), to: header(m.payload, "to"), text: textOf(m.payload) } : null;
    },
    async send(access, raw) {
      return call<{ id: string }>(access, `${GMAIL}/messages/send`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ raw: Buffer.from(raw).toString("base64url") }) });
    },
    async folder(access) {
      const q = `mimeType='${FOLDER}' and appProperties has { key='pantara' and value='folder' } and trashed=false`;
      const found = await call<{ files?: { id: string }[] }>(access, `${DRIVE}?${new URLSearchParams({ q, spaces: "drive", fields: "files(id)", pageSize: "1" })}`);
      if (found.files?.[0]) return found.files[0].id;
      return (await call<{ id: string }>(access, `${DRIVE}?fields=id`, { method: "POST", headers: json, body: JSON.stringify({ name: "Pantara", mimeType: FOLDER, appProperties: { pantara: "folder" } }) })).id;
    },
    async upload(access, folderId, f) {
      if (!/^[\w.+-]+\/[\w.+-]+$/.test(f.mime)) throw new Error("google: bad mime type");
      const b = `pantara-${randomUUID()}`;
      const meta = JSON.stringify({ name: f.name, parents: [folderId], appProperties: { pantara: "saved" }, ...(f.as && { mimeType: f.as }) });
      const body = Buffer.concat([Buffer.from(`--${b}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\ncontent-type: ${f.mime}\r\n\r\n`), f.body, Buffer.from(`\r\n--${b}--\r\n`)]);
      const r = await call<{ id: string; name: string; webViewLink: string }>(access, "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", { method: "POST", headers: { "content-type": `multipart/related; boundary=${b}` }, body });
      return { id: r.id, name: r.name, link: r.webViewLink };
    },
    async share(access, fileId, email) {
      const give = (notify: boolean) => call(access, `${DRIVE}/${encodeURIComponent(fileId)}/permissions?sendNotificationEmail=${notify}&fields=id`, { method: "POST", headers: json, body: JSON.stringify({ type: "user", role: "reader", emailAddress: email }) });
      // Drive refuses a silent share with an address that has no Google account; then its own invitation carries the access
      await give(false).catch((e) => { if ((e as { status?: number }).status === 400) return give(true); throw e; });
    },
    async docRead(access, docId) {
      const d = await call<DocsBody>(access, `${DOCS}/${encodeURIComponent(docId)}`).catch((e) => { if ((e as { status?: number }).status === 404) return null; throw e; });
      if (!d) return null;
      let text = ""; const headings: DocText["headings"] = [];
      for (const c of d.body?.content ?? []) {
        const els = c.paragraph?.elements ?? [];
        const t = els.map((e) => e.textRun?.content ?? "").join("");
        text += t;
        if (/^(HEADING_|TITLE)/.test(c.paragraph?.paragraphStyle?.namedStyleType ?? "") && t.trim() && els[0]?.startIndex !== undefined) headings.push({ text: t.trim(), start: els[0].startIndex, end: els.at(-1)!.endIndex! });
      }
      return { text, revision: d.revisionId ?? "", headings, blocks: docBlocks(d) };
    },
    async sheetRead(access, sheetId) {
      const r = await call<{ values?: unknown[][] }>(access, `${SHEETS}/${encodeURIComponent(sheetId)}/values/A1:Z200`).catch((e) => { if ((e as { status?: number }).status === 404) return null; throw e; });
      return r ? (r.values ?? []).map((row) => row.map((v) => String(v ?? ""))) : null;
    },
    async docEdit(access, docId, e) {
      const requests = "replace" in e ? [{ replaceAllText: { containsText: { text: e.replace.find, matchCase: true }, replaceText: e.replace.with } }]
        : "append" in e ? [{ insertText: { endOfSegmentLocation: {}, text: `\n${e.append}` } }]
        : [{ deleteContentRange: { range: { startIndex: e.heading.start, endIndex: e.heading.end - 1 } } }, { insertText: { location: { index: e.heading.start }, text: e.heading.to } }];
      // the heading's indexes were read a moment ago: a Doc changed since makes Google refuse rather than delete the wrong text
      const writeControl = "heading" in e && e.heading.revision ? { requiredRevisionId: e.heading.revision } : undefined;
      const r = await call<{ replies?: { replaceAllText?: { occurrencesChanged?: number } }[] }>(access, `${DOCS}/${encodeURIComponent(docId)}:batchUpdate`, { method: "POST", headers: json, body: JSON.stringify({ requests, writeControl }) });
      return "replace" in e ? r.replies?.[0]?.replaceAllText?.occurrencesChanged ?? 0 : 1;
    },
  };
}

/** Records what was asked of it; `lost` makes the next refresh fail as Google's would. Never the network (GUIDELINES §5). */
export class FakeGoogle implements GooglePort {
  name = "fake" as const;
  lost = false;
  refreshes = 0;
  sent: string[] = [];
  revoked: string[] = [];
  mail: MailBody[] = [
    { id: "m1", from: "Harbour Bakery <orders@example.com>", to: "you@example.com", subject: "Quote for the spring menu cards", date: "Wed, 3 Dec 2026 09:12:00 +0000", snippet: "Could you send the price for 500 menu cards by Friday?", text: "Hello,\n\nCould you send the price for 500 menu cards by Friday? We open the new menu on the 15th.\n\nThanks" },
    { id: "m2", from: "Studio North <hello@example.org>", to: "you@example.com", subject: "Logo files", date: "Tue, 2 Dec 2026 16:40:00 +0000", snippet: "The final logo files are attached.", text: "The final logo files are attached. Tell us if the colours need a change." },
  ];
  constructor(private as: { email: string; subject: string } = { email: "you@example.com", subject: "fake-subject-1" }) {}
  authUrl(state: string) { const u = new URL(connectorRedirect()); u.searchParams.set("state", state); u.searchParams.set("code", "fake-code"); return u; }
  async exchange(code: string) {
    if (code !== "fake-code") throw new Error("fake google: bad code");
    return { access: "fake-access-0", refresh: "fake-refresh", expiresAt: new Date(Date.now() + 3600_000), scopes: GOOGLE_SCOPES, ...this.as };
  }
  async refresh(refreshToken: string) {
    if (this.lost || refreshToken !== "fake-refresh") throw new GoogleAuthLost("fake google: refresh refused");
    this.refreshes++;
    return { access: `fake-access-${this.refreshes}`, refresh: refreshToken, expiresAt: new Date(Date.now() + 3600_000), scopes: GOOGLE_SCOPES };
  }
  async revoke(token: string) { this.revoked.push(token); }
  async search(_: string, q: string, max: number) {
    const words = q.toLowerCase().split(/\s+/).filter((w) => w && !w.includes(":"));
    return this.mail.filter((m) => words.every((w) => `${m.from} ${m.subject} ${m.text}`.toLowerCase().includes(w))).slice(0, max).map(({ to: _to, text: _text, ...h }) => h);
  }
  async read(_: string, id: string) { return this.mail.find((m) => m.id === id) ?? null; }
  async send(_: string, raw: string) { this.sent.push(raw); return { id: `sent-${this.sent.length}` }; }
  folders: string[] = [];
  drive: (DriveUpload & DriveFile & { folder: string })[] = [];
  shares: { file: string; email: string }[] = [];
  async folder() { if (!this.folders.length) this.folders.push(`folder-${randomUUID()}`); return this.folders[0]!; }
  async upload(_: string, folder: string, f: DriveUpload) {
    const id = `file${this.drive.length + 1}x${randomUUID().slice(0, 8)}`;
    const saved = { id, name: f.name, link: `https://docs.google.com/fake/d/${id}/edit` };
    this.drive.push({ ...f, ...saved, folder });
    if (f.as?.endsWith(".document")) this.docs.set(id, f.body.toString().split("\n").map((l) => ({ text: l.replace(/^#+\s*/, ""), heading: /^#/.test(l) })));
    return saved;
  }
  /** One paragraph per line, "#" lines as headings; indexes from 1 as in Docs. */
  docs = new Map<string, { text: string; heading: boolean }[]>();
  async docRead(_: string, id: string) {
    const ps = this.docs.get(id);
    if (!ps) return null;
    let at = 1; const headings: DocText["headings"] = [];
    for (const p of ps) { if (p.heading && p.text.trim()) headings.push({ text: p.text.trim(), start: at, end: at + p.text.length + 1 }); at += p.text.length + 1; }
    const blocks = ps.map((p): DocBlock => p.heading ? { style: "h1", runs: [{ text: p.text }] } : /^[-*] /.test(p.text) ? { style: "p", list: { ordered: false, level: 0 }, runs: [{ text: p.text.slice(2) }] } : { style: "p", runs: p.text ? [{ text: p.text }] : [] });
    return { text: ps.map((p) => `${p.text}\n`).join(""), revision: "r1", headings, blocks };
  }
  /** Sheets saved from a spreadsheet piece; tests set their values. */
  sheets = new Map<string, string[][]>();
  async sheetRead(_: string, id: string) { return this.sheets.get(id) ?? null; }
  async docEdit(_: string, id: string, e: DocEdit) {
    const ps = this.docs.get(id);
    if (!ps) throw Object.assign(new Error("fake google: 404"), { status: 404 });
    if ("append" in e) { ps.push(...e.append.split("\n").map((t) => ({ text: t, heading: false }))); return 1; }
    if ("heading" in e) {
      let at = 1;
      for (const p of ps) { if (p.heading && at === e.heading.start) { p.text = e.heading.to; return 1; } at += p.text.length + 1; }
      throw Object.assign(new Error("fake google: 400"), { status: 400 });
    }
    let n = 0;
    for (const p of ps) { const parts = p.text.split(e.replace.find); n += parts.length - 1; p.text = parts.join(e.replace.with); }
    return n;
  }
  async share(_: string, file: string, email: string) {
    if (!this.drive.some((d) => d.id === file)) throw Object.assign(new Error("fake google: 404"), { status: 404 });
    this.shares.push({ file, email });
  }
}

let override: GooglePort | null = null;
let localFake: FakeGoogle | null = null;
/** Tests put a FakeGoogle here. */
export function setGooglePort(p: GooglePort | null) { override = p; }

/** The connector this host offers, or null when Google is not set up. LOGIN_TEST_PROVIDER (local and test only) runs the fake end to end. */
export function googlePort(): GooglePort | null {
  if (override) return override;
  const e = env();
  if (e.LOGIN_TEST_PROVIDER) return (localFake ??= new FakeGoogle());
  return e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET ? real(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET) : null;
}
