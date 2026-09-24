/* ─── ROUND 25 · J3 · THE ADDRESS IS PROVEN HERE ────────────────────────────
   ⛔ **A PRIVATE ROUTE AND NOT A PUBLIC ONE.** *The address is read off the
   credential row of whoever is signed in — `verifyEmail` takes no address for
   the same reason — so this page requires a session and `lib/public.ts` does
   not name it.*
   ⚑ **AND IT IS NOT A WALL.** *`J3`: an unverified account may READ and may not
   ACT, so nothing sends a member here; the door lands them here once and every
   surface stays open.* */
import Link from "next/link";
import { Btn } from "@/components/prim";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Verify } from "@/components/Verify";
import { viewer } from "@/lib/db/session";
import { sql } from "@/lib/db/pg";
import { mailConfigured } from "@/lib/db/mail";
import { pageMeta } from "@/lib/surfaces";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("welcome");

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  /* ⛔ ROUND 30 · M3 · `sent=0` MEANS THE CODE DID NOT GO. *Set by
     `joinPantara` when `deliverCode` failed — the one case `mailConfigured()`
     cannot see, because the provider is configured and refused.* */
  const failed = (await searchParams).sent === "0";
  const who = await viewer();
  if (!who) redirect("/welcome?to=%2Fverify");

  const rows = await sql<{ email: string; verified_at: string | null }>(
    `select email, verified_at from credentials where member_id = $1::uuid`, [who.id]).catch(() => []);
  const row = rows[0];
  /* ⛔ A MEMBER WITH NOTHING TO PROVE IS TOLD SO, NOT BOUNCED. *The first
     version redirected to `/`, and `npm run walk` was right to fail on it: a
     route the tree serves that no gate can load is not a route that passed.*
     ⚑ **And it is better product than the redirect was.** `ROUND-15`: a surface
     that silently sends you away is a surface that has refused and not said so.
     A member who bookmarked this, or who proved the address on another device,
     gets an answer and a way onward. */
  const proven = !row || row.verified_at !== null;

  return (
    <Shell title="Your account" sub={proven ? "The address is proven" : "Prove the address"}>
      {proven ? (
        <div className="vf">
          <h1>The address on this account</h1>
          <p>
            {row
              ? <>The address on this account — <b>{row.email}</b> — was proven on{" "}
                  <b>{new Date(Number(row.verified_at)).toISOString().slice(0, 10)}</b>. Everything is open to you.</>
              : <>This account was written into the record rather than joined at the door, so there is no address on it to prove. It can read and it cannot act.</>}
          </p>
          {/* ⛔ ROUND 27 · K1 · AND THE LOOP THIS ROUND OPENED, CLOSED HERE.
              *This page was a dead end: one sentence and one link back.* **A
              member standing on the screen about their own address is the one
              person who should be told what happens when they lose the password
              that goes with it** — and until this round there was no answer to
              give them. ⚑ *It is also what breaks this screen out of the
              fingerprint `npm run walk` rule 11 caught: four routes had
              converged on hero-plus-one-way-out, and a gate screen and a diary
              screen and this one are not the same thing.* */}
          <span className="vf-onward">
            <Btn href="/" tone="brand" size="sm">Back to where the work is</Btn>
            <Btn href="/forgot" size="sm">Change the password</Btn>
          </span>
          <span className="vf-note">
            If you ever lose the password, a six-digit code comes back to this address and setting a
            new one signs out every device.
          </span>
        </div>
      ) : (
        <Verify email={row.email}
          note={failed
            /* ⛔ ONE SENTENCE FOR BOTH FAILURES — refused and unreachable. *The
               member cannot act on the difference, and `J3` is already clear
               that a door does not narrate the software.* **What they can act
               on is both of the ways out, and both are on this screen.** */
            ? "Nothing reached that address — the mail provider did not take it. Ask for another below, or correct the address if it is wrong."
            : mailConfigured() ? null
            : "No mail provider is configured on this install, so the code was written to the server log rather than sent."} />
      )}
    </Shell>
  );
}
