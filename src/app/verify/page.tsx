/* ─── ROUND 25 · J3 · THE ADDRESS IS PROVEN HERE ────────────────────────────
   ⛔ **A PRIVATE ROUTE AND NOT A PUBLIC ONE.** *The address is read off the
   credential row of whoever is signed in — `verifyEmail` takes no address for
   the same reason — so this page requires a session and `lib/public.ts` does
   not name it.*
   ⚑ **AND IT IS NOT A WALL.** *`J3`: an unverified account may READ and may not
   ACT, so nothing sends a member here; the door lands them here once and every
   surface stays open.* */
import Link from "next/link";
import { redirect } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Verify } from "@/components/Verify";
import { viewer } from "@/lib/db/session";
import { sql } from "@/lib/db/pg";
import { mailConfigured } from "@/lib/db/mail";
import { pageMeta } from "@/lib/surfaces";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("welcome");

export default async function VerifyPage() {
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
            <span><Link href="/">Back to where the work is</Link></span>
          </p>
        </div>
      ) : (
        <Verify email={row.email}
          note={mailConfigured() ? null
            : "No mail provider is configured on this install, so the code was written to the server log rather than sent."} />
      )}
    </Shell>
  );
}
