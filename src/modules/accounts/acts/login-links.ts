// accounts.signInWithProvider / connectLogin / disconnectLogin — "Continue with Google, Microsoft or LinkedIn" (design/07 §Sign-in with a provider)
import "../mail";
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { within } from "@/core/rate";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import { hasPassword } from "@/core/secret";
import { openIdentity } from "@/core/login-flow";
import { PROVIDERS, PROVIDER_LABEL, type ProviderIdentity } from "@/core/ports/login";
import type { DeviceInfo } from "@/core/session";
import { finish, secondStep, type SignInShows } from "./sign-in";

const Device = z.object({ ua: z.string().max(1000), ip: z.string().nullable(), country: z.string().nullable() }).optional();
const Sealed = z.string().min(20).max(8000);
const EXPIRED = "That sign-in took too long. Start again from the sign-in page.";

/** `join`: the provider's account is new to Pantara, so /join finishes it with the identity it was handed (accounts.join, `via`). */
export type ProviderShows = SignInShows | { needs: "join" };

function identityOf(sealed: string): ProviderIdentity {
  const id = openIdentity(sealed);
  if (!id) throw new Refused(EXPIRED, "bad-ticket");
  return id;
}

export const signInWithProvider = defineAct({
  name: "accounts.signInWithProvider",
  input: z.object({ identity: Sealed, device: Device, to: z.string().max(500).optional() }),
  requires: "none",
  rate: { gate: "signin.ip", subject: (i) => i.device?.ip ?? null },
  async run({ input, tx, emit }) {
    const id = identityOf(input.identity);
    const label = PROVIDER_LABEL[id.provider];
    const device: DeviceInfo = input.device ?? { ua: "", ip: null, country: null };
    const link = await tx.selectFrom("login_links").select(["id", "person_id"]).where("provider", "=", id.provider).where("subject", "=", id.subject).forUpdate().executeTakeFirst();
    let personId = link?.person_id ?? null;
    if (link) {
      await tx.updateTable("login_links").set({ last_used_at: new Date() }).where("id", "=", link.id).execute();
    } else {
      if (!id.email) throw new Refused(`${label} did not share an email address, so Pantara cannot tell whose account this is. Sign in with your password, or join with your address.`, "no-email");
      const person = await tx.selectFrom("persons").select(["id", "state", "verified_at"]).where("email", "=", id.email).forUpdate().executeTakeFirst();
      if (!person || person.state === "deleted") return did<ProviderShows>(`Finish joining with ${label}.`, { href: "/join?via=1", shows: { needs: "join" } });
      // an address the provider has not checked proves nothing: linking on it would hand the account to whoever typed it there
      if (!id.emailVerified) throw new Refused(`${id.email} already has a Pantara account, and ${label} has not confirmed the address is yours. Sign in with your password, then connect ${label} from Settings.`, "unverified-email");
      // an account whose address was never confirmed may have been started by someone else; the reset code to that address settles who owns it
      if (!person.verified_at) throw new Refused(`An account with ${id.email} was started but its address was never confirmed. Reset its password from "Forgotten your password?" (the code goes to that address), then connect ${label} from Settings.`, "unconfirmed-account");
      await tx.insertInto("login_links").values({ id: uuidv7(), person_id: person.id, provider: id.provider, subject: id.subject, email: id.email, last_used_at: new Date() }).execute();
      const ev = await emit({ name: "login.connected", subjectType: "person", subjectId: person.id, data: { provider: id.provider, by: "address" } });
      // always told: a provider that signs the account in is as strong as a password (the change-password notice's rule, 26 N-3)
      await notify(tx, { personId: person.id, category: "security", kind: "security.login_connected", title: `${label} now signs you in to Pantara`, body: `${label} (${id.email}) was connected because it confirmed your address. If that was not you, disconnect it in Settings and change your password.`, href: "/settings#security", eventId: ev.id });
      personId = person.id;
    }
    const p = await tx.selectFrom("persons").select(["state", "totp_enabled_at"]).where("id", "=", personId!).executeTakeFirstOrThrow();
    if (p.state === "deleted") throw new Refused(EXPIRED, "bad-ticket");
    if (p.totp_enabled_at) return secondStep(tx, personId!); // a provider replaces the password, never the second factor
    return finish(tx, emit, personId!, device, input.to);
  },
});

export const connectLogin = defineAct({
  name: "accounts.connectLogin",
  input: z.object({ identity: Sealed }),
  requires: "session",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const id = identityOf(input.identity);
    const label = PROVIDER_LABEL[id.provider];
    const taken = await tx.selectFrom("login_links").select("person_id").where("provider", "=", id.provider).where("subject", "=", id.subject).executeTakeFirst();
    if (taken?.person_id === actor.personId) return did(`${label} already signs you in.`, { href: "/settings#security" });
    if (taken) throw new Refused(`That ${label} account already signs in to another Pantara account. Disconnect it there first.`, "taken");
    const mine = await tx.selectFrom("login_links").select("email").where("person_id", "=", actor.personId).where("provider", "=", id.provider).executeTakeFirst();
    if (mine) throw new Refused(`Another ${label} account${mine.email ? ` (${mine.email})` : ""} already signs you in. Disconnect it first.`, "already");
    await tx.insertInto("login_links").values({ id: uuidv7(), person_id: actor.personId, provider: id.provider, subject: id.subject, email: id.email }).execute();
    const ev = await emit({ name: "login.connected", subjectType: "person", subjectId: actor.personId, data: { provider: id.provider, by: "settings" } });
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.login_connected", title: `${label} now signs you in to Pantara`, body: `${label}${id.email ? ` (${id.email})` : ""} was connected from Settings. If that was not you, disconnect it there and change your password.`, href: "/settings#security", eventId: ev.id });
    return did(`${label} connected. It signs you in from now on.`, { href: "/settings#security" });
  },
});

export const disconnectLogin = defineAct({
  name: "accounts.disconnectLogin",
  input: z.object({ provider: z.enum(PROVIDERS) }),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const label = PROVIDER_LABEL[input.provider];
    const p = await tx.selectFrom("persons").select("password_hash").where("id", "=", actor.personId).forUpdate().executeTakeFirstOrThrow();
    const links = await tx.selectFrom("login_links").select(["id", "provider"]).where("person_id", "=", actor.personId).execute();
    const link = links.find((l) => l.provider === input.provider);
    if (!link) throw new Refused(`${label} is not connected.`, "not-connected");
    // the last way in is never removed: with no password and no other provider the account could not be opened again
    if (!hasPassword(p.password_hash) && links.length === 1) throw new Refused(`${label} is your only way in. Set a password first ("Forgotten your password?" on the sign-in page sends a code to your address), then disconnect it.`, "last-way-in");
    await tx.deleteFrom("login_links").where("id", "=", link.id).execute();
    const ev = await emit({ name: "login.disconnected", subjectType: "person", subjectId: actor.personId, data: { provider: input.provider } });
    await notify(tx, { personId: actor.personId, category: "security", kind: "security.login_disconnected", title: `${label} no longer signs you in to Pantara`, body: `It was disconnected in Settings. If that was not you, change your password and reach support from Help.`, href: "/settings#security", eventId: ev.id });
    return did(`${label} disconnected.`, { href: "/settings#security" });
  },
});
