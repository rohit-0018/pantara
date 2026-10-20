// The journeys' stand-in for a provider's consent screen (LOGIN_TEST_PROVIDER; env() refuses it on a host): a form that says who signs in,
// then the same return a real provider makes. Not found everywhere else.
import { NextResponse } from "next/server";
import { env } from "@/core/env";
import { isProviderId } from "@/core/ports/login";

export const dynamic = "force-dynamic";

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(req: Request) {
  if (!env().LOGIN_TEST_PROVIDER) return new NextResponse("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const provider = q.get("provider") ?? "";
  const state = q.get("state") ?? "";
  if (!isProviderId(provider)) return new NextResponse("Not found", { status: 404 });
  if (q.get("go")) {
    const code = Buffer.from(JSON.stringify({ sub: q.get("sub"), email: q.get("email"), name: q.get("name"), verified: q.get("verified") === "on" })).toString("base64url");
    const back = new URL(`/api/auth/${provider}/callback`, env().APP_URL);
    if (q.get("deny")) back.searchParams.set("error", "access_denied"); else back.searchParams.set("code", code);
    back.searchParams.set("state", state);
    return NextResponse.redirect(back, 303);
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test ${esc(provider)} sign-in</title></head><body>
<h1>Test ${esc(provider)} sign-in</h1>
<form method="get" action="/api/auth/test-consent">
<input type="hidden" name="provider" value="${esc(provider)}"><input type="hidden" name="state" value="${esc(state)}"><input type="hidden" name="go" value="1">
<label>Subject <input name="sub" required></label>
<label>Email <input name="email" type="email"></label>
<label>Name <input name="name"></label>
<label><input type="checkbox" name="verified" checked> Address confirmed</label>
<button type="submit">Allow</button> <button type="submit" name="deny" value="1">Cancel</button>
</form></body></html>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
