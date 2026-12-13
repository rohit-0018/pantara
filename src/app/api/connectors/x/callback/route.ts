// X's return: state checked against this session's cookie, code exchanged with PKCE, tokens stored sealed by the act (client 2026-12-13).
import "@/registry/jobs";
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { log } from "@/core/log";
import { viewer } from "@/core/session";
import { xPort } from "@/core/ports/x";
import { connectX, sealXGrant } from "@/modules/connectors/acts/x";
import { takeConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";

const back = (to: string, word: string) => {
  const home = new URL(env().APP_URL); let u = new URL(to, home);
  if (u.origin !== home.origin) u = new URL("/studio", home);
  u.searchParams.set("x", word); return NextResponse.redirect(u, 303);
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const flow = await takeConnect(q.get("state"), "x");
  if (!flow) return back("/settings#connections", "expired");
  const actor = await viewer();
  if (!actor || actor.sessionId !== flow.sessionId) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(flow.to)}`, env().APP_URL), 303);
  if (q.get("error")) return back(flow.to, q.get("error") === "access_denied" ? "cancelled" : "failed");
  const code = q.get("code"); const port = xPort();
  if (!port || !code || code.length > 4000) return back(flow.to, "failed");
  let grant;
  try { grant = await port.exchange(code, flow.verifier); }
  catch (e) { log.warn({ err: String(e) }, "x connect exchange failed"); return back(flow.to, "failed"); }
  const out = await connectX({ grant: sealXGrant(grant) }, { actor });
  return back(flow.to, out.ok ? "connected" : out.code === "scopes" ? "scopes" : "failed");
}
