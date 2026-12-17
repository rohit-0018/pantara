// The provider's return: the state must match the flow cookie, the code is exchanged for the identity, and the act decides what it opens
// (design/07 §Sign-in with a provider). Every outcome is a redirect to a page that says it; nothing from the provider is shown raw.
import "@/registry/jobs"; // listeners must exist in the bundle that runs the act
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { log } from "@/core/log";
import { viewer, deviceFromRequest, setSessionCookie, setSecondTicket } from "@/core/session";
import { isProviderId, loginProvider } from "@/core/ports/login";
import { takeFlow, sealIdentity, setJoinVia, type Flow } from "@/core/login-flow";
import { signInWithProvider, connectLogin, type ProviderShows } from "@/modules/accounts/acts/login-links";
import { takeProviderProfile } from "@/modules/accounts/acts/links";

export const dynamic = "force-dynamic";

const go = (path: string) => NextResponse.redirect(new URL(path, env().APP_URL), 303);
const withTo = (f: Flow | null) => (f?.to ? `&to=${encodeURIComponent(f.to)}` : "");
const failed = (f: Flow | null, provider: string, code: string) =>
  f?.intent === "link" ? go(`/settings?login=${encodeURIComponent(code)}&provider=${provider}#security`) : go(`/enter?login=${encodeURIComponent(code)}&provider=${provider}${withTo(f)}`);

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: id } = await params;
  const q = new URL(req.url).searchParams;
  const flow = await takeFlow(id, q.get("state"));
  if (!isProviderId(id)) return new NextResponse("Not found", { status: 404 });
  if (!flow) return failed(null, id, "expired");
  if (q.get("error")) return failed(flow, id, q.get("error") === "access_denied" ? "cancelled" : "failed"); // the member said no, or the provider refused
  const p = loginProvider(id);
  if (!p) return failed(flow, id, "off");
  const code = q.get("code");
  if (!code || code.length > 4000) return failed(flow, id, "failed");
  let identity;
  try { identity = await p.identify(code, flow.verifier); }
  catch (e) { log.warn({ provider: id, err: String(e) }, "provider sign-in failed"); return failed(flow, id, "failed"); }
  const sealed = sealIdentity(identity);

  if (flow.intent === "link") {
    const actor = await viewer();
    // the account that asked to connect is the one that finishes: a different session (signed out, switched) starts again
    if (!actor || actor.sessionId !== flow.sessionId) return go("/enter?to=%2Fsettings%23security");
    const out = await connectLogin({ identity: sealed }, { actor });
    // sign-up's links question asked for the name and photo only (item 80.5): they are taken, then the question again
    if (flow.to?.startsWith("/start?step=links")) {
      const took = out.ok ? await takeProviderProfile({ identity: sealed }, { actor }) : out;
      return go(`/start?step=links&login=${took.ok ? "profile" : encodeURIComponent(took.code)}`);
    }
    return go(`/settings?login=${out.ok ? "connected" : encodeURIComponent(out.code)}&provider=${id}#security`);
  }

  const out = await signInWithProvider({ identity: sealed, device: await deviceFromRequest(), to: flow.to ?? undefined }, { actor: null });
  if (!out.ok) return failed(flow, id, out.code);
  const s = out.shows as ProviderShows;
  if ("needs" in s && s.needs === "join") {
    await setJoinVia(sealed);
    const extra = [flow.member && `member=${flow.member}`, flow.invite && `invite=${flow.invite}`].filter(Boolean).join("&");
    return go(`/join?via=1${extra ? `&${extra}` : ""}${withTo(flow)}`);
  }
  if ("needs" in s && s.needs === "2fa") {
    await setSecondTicket(s.ticket); // the ticket rides in its own cookie, never the address (25 T-28)
    return go(`/enter/second${flow.to ? `?to=${encodeURIComponent(flow.to)}` : ""}`);
  }
  if ("sessionToken" in s) await setSessionCookie(s.sessionToken);
  return go(out.href ?? "/");
}
