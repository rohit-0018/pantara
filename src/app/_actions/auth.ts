"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
// Three-line wrappers: read the form, call the act, set or clear the cookie, return what it said.
import { redirect } from "next/navigation";
import type { Outcome } from "@/core/act";
import { deviceFromRequest, setSessionCookie, clearSessionCookie, viewer, setSecondTicket, readSecondTicket, clearSecondTicket } from "@/core/session";
import { join } from "@/modules/accounts/acts/join";
import { signIn, signInSecond, signInWithRecovery } from "@/modules/accounts/acts/sign-in";
import { verifyEmail, resendCode, correctEmail } from "@/modules/accounts/acts/verify";
import { requestReset, resetPassword } from "@/modules/accounts/acts/reset";
import { signOut } from "@/modules/accounts/acts/sessions";
import { undoEmailChange } from "@/modules/accounts/acts/credentials";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
import { readJoinVia, clearJoinVia } from "@/core/login-flow";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);

export async function joinAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  // joining through a provider: its sealed identity comes from the /join cookie, never from the form (core/login-flow)
  const via = str(data, "via") ? await readJoinVia() ?? "expired" : undefined;
  const out = await join({
    email: str(data, "email"), password: via ? undefined : str(data, "password"), via, handle: str(data, "handle"), companyName: str(data, "companyName"), personName: str(data, "personName") || undefined,
    kind: str(data, "kind") ?? "company", inviteCode: str(data, "inviteCode") || undefined, memberInviteToken: str(data, "memberInviteToken") || undefined, to: str(data, "to") || undefined,
    consent: { analytics: data.get("analytics") === "on" }, device: await deviceFromRequest(),
    acceptTerms: data.get("acceptTerms") === "on", termsVersionId: str(data, "termsVersionId") || undefined,
  }, { actor: null });
  if (out.ok && out.shows && typeof out.shows === "object" && "sessionToken" in out.shows) await setSessionCookie((out.shows as { sessionToken: string }).sessionToken);
  if (out.ok && via) await clearJoinVia();
  return withoutSecrets(out);
}

/** The cookie carries the session; the response must not (it would sit in React state and any proxy log). */
function withoutSecrets(out: Outcome): Outcome { return out.ok ? { ...out, shows: undefined } : out; }

export async function signInAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  const out = await signIn({ email: str(data, "email"), password: str(data, "password"), to: str(data, "to"), device: await deviceFromRequest() }, { actor: null });
  if (out.ok && out.shows && typeof out.shows === "object") {
    const s = out.shows as { sessionToken?: string; needs?: string; ticket?: string };
    if (s.sessionToken) await setSessionCookie(s.sessionToken);
    // the ticket goes in an httpOnly cookie for /enter, never the address (25 T-28)
    if (s.needs === "2fa" && s.ticket) { await setSecondTicket(s.ticket); return { ...withoutSecrets(out), href: `/enter/second${str(data, "to") ? `?to=${encodeURIComponent(str(data, "to")!)}` : ""}` }; }
  }
  return withoutSecrets(out);
}

export async function signInSecondAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  const recovery = str(data, "recoveryCode");
  const ticket = await readSecondTicket(); // from the cookie only: a ticket is never read from the address or the form (25 T-28)
  if (!ticket) return { ok: false, refused: true, says: "That sign-in step expired. Start again from the sign-in page.", code: "bad-ticket", href: "/enter" };
  const out = recovery
    ? await signInWithRecovery({ ticket, recoveryCode: recovery, to: str(data, "to"), device: await deviceFromRequest() }, { actor: null })
    : await signInSecond({ ticket, code: str(data, "code"), to: str(data, "to"), device: await deviceFromRequest() }, { actor: null });
  if (out.ok && out.shows && typeof out.shows === "object" && "sessionToken" in out.shows) { await setSessionCookie((out.shows as { sessionToken: string }).sessionToken); await clearSecondTicket(); }
  return withoutSecrets(out);
}

export async function verifyAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  return verifyEmail({ code: str(data, "code"), to: str(data, "to") || undefined });
}
export async function resendAction(_: Outcome | null, __: FormData): Promise<Outcome> { opFrom(__); return resendCode({}); }
export async function correctEmailAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data); return correctEmail({ email: str(data, "email") }); }
export async function requestResetAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data); return requestReset({ email: str(data, "email") }, { actor: null }); }
/** "This wasn't me" from the old address (26 N-4), with a password the account had (28 K-1): every session ends, this browser's too. */
export async function undoEmailAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  const out = await undoEmailChange({ token: str(data, "token"), password: str(data, "password") }, { actor: null });
  if (out.ok) await clearSessionCookie();
  return out;
}
export async function resetAction(_: Outcome | null, data: FormData): Promise<Outcome> { opFrom(data);
  return resetPassword({ email: str(data, "email"), code: str(data, "code"), password: str(data, "password") }, { actor: null });
}

export async function signOutAction() {
  const actor = await viewer();
  if (actor) await signOut({}, { actor });
  await clearSessionCookie();
  redirect("/welcome");
}
