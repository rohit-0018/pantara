// Google's return for GEO's first-party data: state checked against this session's cookie, code exchanged with PKCE, the grant sealed
// for the act, which stores the tokens sealed with APP_KEY.
import "@/registry/jobs";
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { log } from "@/core/log";
import { viewer } from "@/core/session";
import { googleDataPort } from "@/core/ports/google-data";
import { connectGoogleData, sealDataGrant } from "@/modules/seo/acts/first-party";
import { takeConnect } from "@/modules/connectors/flow";

export const dynamic = "force-dynamic";
const BACK = "/seo/ai?tab=first-party";

const back = (word: string) => { const u = new URL(BACK, env().APP_URL); u.searchParams.set("google", word); return NextResponse.redirect(u, 303); };

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const flow = await takeConnect(q.get("state"), "gdata");
  if (!flow) return back("expired");
  const actor = await viewer();
  if (!actor || actor.sessionId !== flow.sessionId) return NextResponse.redirect(new URL(`/enter?to=${encodeURIComponent(BACK)}`, env().APP_URL), 303);
  if (q.get("error")) return back(q.get("error") === "access_denied" ? "cancelled" : "failed");
  const code = q.get("code"); const port = googleDataPort();
  if (!port || !code || code.length > 4000) return back("failed");
  let grant;
  try { grant = await port.exchange(code, flow.verifier); }
  catch (e) { log.warn({ err: String(e) }, "google data exchange failed"); return back("failed"); }
  const out = await connectGoogleData({ grant: sealDataGrant(grant) }, { actor });
  return back(out.ok ? "connected" : out.code === "scopes" ? "scopes" : out.code === "plan" ? "plan" : "failed");
}
