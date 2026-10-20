// "Continue with …": seal a fresh state and PKCE verifier in the flow cookie and send the member to the provider (design/07 §Sign-in with a
// provider). `intent=link` connects the provider to the signed-in account (Settings); anything else signs in or starts a join.
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { viewer } from "@/core/session";
import { safePath } from "@/core/public-routes";
import { isProviderId, loginProvider } from "@/core/ports/login";
import { flowSecrets, startFlow } from "@/core/login-flow";

export const dynamic = "force-dynamic";

const back = (path: string) => NextResponse.redirect(new URL(path, env().APP_URL), 303);
const short = (v: string | null, max: number) => (v && v.length <= max && /^[A-Za-z0-9_-]+$/.test(v) ? v : null);

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: id } = await params;
  const p = isProviderId(id) ? loginProvider(id) : null;
  if (!p || !isProviderId(id)) return new NextResponse("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const intent = q.get("intent") === "link" ? "link" : "signin";
  const actor = intent === "link" ? await viewer() : null;
  if (intent === "link" && !actor) return back("/enter?to=%2Fsettings%23security");
  const to = q.get("to") ? safePath(q.get("to")) : null;
  const { state, verifier } = flowSecrets();
  await startFlow({ provider: id, state, verifier, intent, sessionId: actor?.sessionId ?? null, to, member: short(q.get("member"), 200), invite: short(q.get("invite"), 64) });
  return NextResponse.redirect(p.authUrl(state, verifier), 303);
}
