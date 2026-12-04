// Google's return: state checked against this session's cookie, code exchanged with PKCE, tokens stored sealed by the act.
import "@/registry/jobs";
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { log } from "@/core/log";
import { viewer } from "@/core/session";
import { googlePort } from "@/core/ports/google";
import { connectGoogle, sealGrant } from "@/modules/connectors/acts/google";
import { takeConnect } from "@/modules/connectors/flow";
import { loginProvider } from "@/core/ports/login";
import { sealIdentity } from "@/core/login-flow";
import { connectLogin } from "@/modules/accounts/acts/login-links";

export const dynamic = "force-dynamic";

const back = (to: string, word: string) => {
  const home = new URL(env().APP_URL); let u = new URL(to, home);
  if (u.origin !== home.origin) u = new URL("/studio", home);
  u.searchParams.set("google", word); return NextResponse.redirect(u, 303);
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const flow = await takeConnect(q.get("state"));
  if (!flow) return back("/settings#connectors", "expired");
  const actor = await viewer();
  if (!actor || actor.sessionId !== flow.sessionId) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(flow.to)}`, env().APP_URL), 303);
  if (q.get("error")) return back(flow.to, q.get("error") === "access_denied" ? "cancelled" : "failed");
  const code = q.get("code"); const port = googlePort();
  if (!port || !code || code.length > 4000) return back(flow.to, "failed");
  let grant;
  try { grant = await port.exchange(code, flow.verifier); }
  catch (e) { log.warn({ err: String(e) }, "google connect exchange failed"); return back(flow.to, "failed"); }
  const out = await connectGoogle({ grant: sealGrant(grant) }, { actor });
  // one Google row in Settings (owner 2026-12-05): the same verified account also signs in; refused when it signs another account in
  if (out.ok && grant.emailVerified && loginProvider("google")) await connectLogin({ identity: sealIdentity({ provider: "google", subject: grant.subject, email: grant.email, emailVerified: true, name: null }) }, { actor });
  return back(flow.to, out.ok ? "connected" : out.code === "scopes" ? "scopes" : "failed");
}
