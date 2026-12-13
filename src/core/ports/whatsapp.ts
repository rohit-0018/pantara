// The Studio's WhatsApp (client 2026-12-12: "all connectors ... read data from those and do everything the Studio does now"). Only a
// WhatsApp Business number connects, through Meta's Embedded Signup (developers.facebook.com/docs/whatsapp/embedded-signup), run here as a
// plain redirect with the signup's configuration id; the WhatsApp Business app keeps working on the same number (coexistence). Meta sends
// the number's messages to Pantara's one webhook. A free-form reply is allowed only within 24 hours of the person's last message; after
// that WhatsApp takes only a template Meta approved, which this does not send.
import { createHmac, timingSafeEqual } from "node:crypto";
import { shown } from "@/core/features";
import { env } from "../env";

export const GRAPH = "https://graph.facebook.com/v23.0";
/** Meta's limit for one text message */
export const WHATSAPP_TEXT_MAX = 4096;

export type WaNumber = { wabaId: string; phoneNumberId: string; display: string; name: string };
/** Meta said the token is no longer good (removed in the WhatsApp Business app or Business settings): only connecting again helps. */
export class WaAuthLost extends Error {}
/** Meta refused one request in its own words (outside the 24-hour window, a number not on WhatsApp, a limit). */
export class WaRefused extends Error { constructor(m: string, readonly window = false) { super(m); } }

export interface WhatsAppPort {
  name: "whatsapp" | "fake";
  authUrl(state: string): URL;
  /** the business token Embedded Signup's code stands for */
  exchange(code: string): Promise<string>;
  /** the number the member shared with Pantara on Meta's screen; null when none was */
  shared(token: string): Promise<WaNumber | null>;
  /** Meta sends this account's messages to Pantara's webhook from now on */
  subscribe(token: string, wabaId: string): Promise<void>;
  unsubscribe(token: string, wabaId: string): Promise<void>;
  send(token: string, phoneNumberId: string, to: string, text: string): Promise<{ id: string }>;
}

export const whatsappRedirect = () => `${env().APP_URL.replace(/\/$/, "")}/api/connectors/whatsapp/callback`;
const TIMEOUT_MS = 15_000;

async function graph<T>(path: string, init: { method?: "GET" | "POST" | "DELETE"; token?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, { method: init.method ?? "GET", headers: { ...(init.token && { authorization: `Bearer ${init.token}` }), ...(init.body !== undefined && { "content-type": "application/json" }) },
    ...(init.body !== undefined && { body: JSON.stringify(init.body) }), signal: AbortSignal.timeout(TIMEOUT_MS) });
  const out = (await res.json().catch(() => null)) as (T & { error?: { message?: string; code?: number; error_user_msg?: string } }) | null;
  const err = out?.error;
  if (err || !res.ok) {
    if (err?.code === 190 || res.status === 401) throw new WaAuthLost("whatsapp: token refused");
    // 131047: more than 24 hours since the person's last message; 131026: the number cannot receive it
    if (err?.code === 131047) throw new WaRefused("More than 24 hours have passed since their last message, so WhatsApp only allows a template Meta approved.", true);
    if (res.status >= 400 && res.status < 500) throw new WaRefused(String(err?.error_user_msg ?? err?.message ?? "WhatsApp refused it.").slice(0, 300));
    throw new Error(`whatsapp ${res.status}`);
  }
  return out as T;
}

function real(appId: string, secret: string, configId: string): WhatsAppPort {
  return {
    name: "whatsapp",
    authUrl(state) {
      const u = new URL("https://www.facebook.com/v23.0/dialog/oauth");
      u.search = new URLSearchParams({ client_id: appId, redirect_uri: whatsappRedirect(), state, config_id: configId, response_type: "code", override_default_response_type: "true",
        // the WhatsApp Business app's own number, kept working in the app (coexistence)
        extras: JSON.stringify({ setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" }) }).toString();
      return u;
    },
    async exchange(code) {
      const o = await graph<{ access_token: string }>(`/oauth/access_token?${new URLSearchParams({ client_id: appId, client_secret: secret, redirect_uri: whatsappRedirect(), code })}`);
      return o.access_token;
    },
    async shared(token) {
      // the accounts this token was granted, as Meta's granular scopes name them; then the number under the first that has one
      const d = await graph<{ data?: { granular_scopes?: { scope: string; target_ids?: string[] }[] } }>(`/debug_token?${new URLSearchParams({ input_token: token, access_token: `${appId}|${secret}` })}`);
      const wabas = d.data?.granular_scopes?.find((s) => s.scope === "whatsapp_business_management")?.target_ids ?? [];
      for (const waba of wabas.slice(0, 5)) {
        const p = await graph<{ data?: { id: string; display_phone_number?: string; verified_name?: string }[] }>(`/${waba}/phone_numbers?fields=id,display_phone_number,verified_name`, { token });
        const n = p.data?.[0];
        if (n) return { wabaId: waba, phoneNumberId: n.id, display: (n.display_phone_number ?? "").slice(0, 40), name: (n.verified_name ?? "").slice(0, 200) };
      }
      return null;
    },
    async subscribe(token, wabaId) { await graph(`/${wabaId}/subscribed_apps`, { method: "POST", token }); },
    async unsubscribe(token, wabaId) { await graph(`/${wabaId}/subscribed_apps`, { method: "DELETE", token }); },
    async send(token, phoneNumberId, to, text) {
      const o = await graph<{ messages?: { id: string }[] }>(`/${phoneNumberId}/messages`, { method: "POST", token, body: { messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { body: text, preview_url: false } } });
      return { id: o.messages?.[0]?.id ?? "" };
    },
  };
}

/** Tests' WhatsApp: one shared number, what was sent, a lost token or a refusal on demand. Never the network (GUIDELINES §5). */
export class FakeWhatsApp implements WhatsAppPort {
  name = "fake" as const;
  number: WaNumber | null = { wabaId: "880001", phoneNumberId: "990001", display: "+44 7700 900123", name: "Harbor Mint Labs" };
  subscribed: string[] = [];
  sent: { phoneNumberId: string; to: string; text: string }[] = [];
  lost = false;
  refuse: WaRefused | null = null;
  private next = 1;
  authUrl(state: string) { const u = new URL(whatsappRedirect()); u.searchParams.set("state", state); u.searchParams.set("code", "fake-code"); return u; }
  async exchange(code: string) { if (code !== "fake-code") throw new Error("fake whatsapp: bad code"); return "fake-wa-token"; }
  async shared() { return this.number; }
  async subscribe(_: string, wabaId: string) { this.subscribed.push(wabaId); }
  async unsubscribe(_: string, wabaId: string) { this.subscribed = this.subscribed.filter((w) => w !== wabaId); }
  async send(token: string, phoneNumberId: string, to: string, text: string) {
    if (this.lost || token !== "fake-wa-token") throw new WaAuthLost("fake whatsapp: token refused");
    if (this.refuse) throw this.refuse;
    this.sent.push({ phoneNumberId, to, text });
    return { id: `wamid.fake${this.next++}` };
  }
}

let override: WhatsAppPort | null = null;
/** Tests put a FakeWhatsApp here. */
export function setWhatsAppPort(p: WhatsAppPort | null) { override = p; }

/** The connector this host offers, or null: hidden until "whatsapp" is on (core/features.ts), and only with Pantara's Meta app set. */
export function whatsappPort(): WhatsAppPort | null {
  if (override) return override;
  return shown("whatsapp") ? whatsappClient() : null;
}
/** The client whether or not the connector is shown: a number connected before it was hidden is still let go on disconnect. */
export function whatsappClient(): WhatsAppPort | null {
  if (override) return override;
  const e = env();
  return e.META_APP_ID && e.META_APP_SECRET && e.WHATSAPP_CONFIG_ID ? real(e.META_APP_ID, e.META_APP_SECRET, e.WHATSAPP_CONFIG_ID) : null;
}

/** Meta signs every webhook call with the app secret (X-Hub-Signature-256: sha256=<hex HMAC of the raw body>). */
export function whatsappSigned(raw: string, header: string | null, secret = env().META_APP_SECRET): boolean {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(raw, "utf8").digest("hex")), got = Buffer.from(header.slice(7));
  return want.length === got.length && timingSafeEqual(want, got);
}
/** The token Meta echoes when the webhook is set up in the app's dashboard. */
export const whatsappVerifyToken = (): string | null => env().WHATSAPP_VERIFY_TOKEN ?? null;
