// One trip to an app's consent screen (Google, X, WhatsApp, and the company's Google data for GEO): state and PKCE verifier sealed in a cookie bound to the session, one cookie per app.
import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { cookieOptions } from "@/core/session";
import { seal, unseal, flowSecrets } from "@/core/login-flow";

export type ConnectApp = "google" | "x" | "whatsapp" | "gdata";
const COOKIE: Record<ConnectApp, string> = { google: "pantara.gconnect", x: "pantara.xconnect", whatsapp: "pantara.waconnect", gdata: "pantara.gdconnect" };
const KIND = { google: "gconnect", x: "xconnect", whatsapp: "waconnect", gdata: "gdconnect" } as const;
const MS = 10 * 60_000;
const opts = () => ({ ...cookieOptions(), path: "/api/connectors", maxAge: MS / 1000 });
export type ConnectFlow = { state: string; verifier: string; sessionId: string; to: string };

export async function startConnect(sessionId: string, to: string, app: ConnectApp = "google") {
  const f: ConnectFlow = { ...flowSecrets(), sessionId, to };
  (await cookies()).set(COOKIE[app], seal(KIND[app], f, MS), opts());
  return f;
}

/** The flow this return belongs to, spent on reading; null when the state does not match (forged or replayed). */
export async function takeConnect(state: string | null, app: ConnectApp = "google"): Promise<ConnectFlow | null> {
  const jar = await cookies();
  const f = unseal<string, ConnectFlow>(KIND[app], jar.get(COOKIE[app])?.value);
  jar.set(COOKIE[app], "", { ...opts(), maxAge: 0 });
  if (!f || !state || f.state.length !== state.length) return null;
  return timingSafeEqual(Buffer.from(f.state), Buffer.from(state)) ? f : null;
}
