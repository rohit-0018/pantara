// What an account with no password is told when an act asks for one (it joined through a provider; design/07 §Sign-in with a provider).
export const NO_PASSWORD_YET = "Your account has no password yet: you sign in with a connected provider. Set one first (\"Forgotten your password?\" on the sign-in page sends a code to your address), then try again.";

/** What /enter and Settings say after a trip to a provider, by the code in the address (`?login=`): the act's own sentence cannot ride in
 *  an address, so each outcome a member can meet has its words here. */
export function loginSays(code: string | undefined, provider: string): { tone: "ok" | "no"; says: string } | null {
  const p = provider === "microsoft" ? "Microsoft" : provider === "linkedin" ? "LinkedIn" : provider === "google" ? "Google" : "The provider";
  switch (code) {
    case "connected": return { tone: "ok", says: `${p} connected. It signs you in from now on.` };
    case "cancelled": return { tone: "no", says: `${p} sign-in was cancelled. Nothing changed.` };
    case "expired": case "bad-ticket": return { tone: "no", says: "That sign-in took too long or was opened twice. Start again." };
    case "failed": return { tone: "no", says: `${p} did not answer as expected. Try again in a minute, or use your password.` };
    case "off": return { tone: "no", says: `${p} sign-in is not switched on here.` };
    case "no-email": return { tone: "no", says: `${p} did not share an email address, so Pantara cannot tell whose account it is. Sign in with your password, or join with your address.` };
    case "unverified-email": return { tone: "no", says: `That address already has a Pantara account, and ${p} has not confirmed the address is yours. Sign in with your password, then connect ${p} from Settings.` };
    case "unconfirmed-account": return { tone: "no", says: `An account with that address was started but never confirmed. Reset its password from "Forgotten your password?" (the code goes to that address), then connect ${p} from Settings.` };
    case "taken": return { tone: "no", says: `That ${p} account already signs in to another Pantara account. Disconnect it there first.` };
    case "already": return { tone: "no", says: `Another ${p} account already signs you in. Disconnect it first.` };
    case "rate-limited": return { tone: "no", says: "Too many tries just now. Wait a few minutes, then try again." };
    default: return code ? { tone: "no", says: `${p} sign-in did not finish. Try again, or use your password.` } : null;
  }
}
