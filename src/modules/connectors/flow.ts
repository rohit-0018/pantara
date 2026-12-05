// One trip to Google's consent screen: state and PKCE verifier sealed in a cookie bound to the session.
import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { cookieOptions } from "@/core/session";
import { seal, unseal, flowSecrets } from "@/core/login-flow";

const COOKIE = "pantara.gconnect";
const MS = 10 * 60_000;
const opts = () => ({ ...cookieOptions(), path: "/api/connectors", maxAge: MS / 1000 });
export type ConnectFlow = { state: string; verifier: string; sessionId: string; to: string };

export async function startConnect(sessionId: string, to: string) {
  const f: ConnectFlow = { ...flowSecrets(), sessionId, to };
  (await cookies()).set(COOKIE, seal("gconnect", f, MS), opts());
  return f;
}

/** The flow this return belongs to, spent on reading; null when the state does not match (forged or replayed). */
export async function takeConnect(state: string | null): Promise<ConnectFlow | null> {
  const jar = await cookies();
  const f = unseal<"gconnect", ConnectFlow>("gconnect", jar.get(COOKIE)?.value);
  jar.set(COOKIE, "", { ...opts(), maxAge: 0 });
  if (!f || !state || f.state.length !== state.length) return null;
  return timingSafeEqual(Buffer.from(f.state), Buffer.from(state)) ? f : null;
}
