/* ─── ROUND 21 · D4 · THE DOOR LISTS THE MEMBERS WHO EXIST ──────────────────

   ⛔ **AND IT SAYS WHAT SIGNING IN AS SOMEBODY ELSE ACTUALLY GETS YOU, WHICH IS
   THE HONEST HALF OF THIS ROUND.** *`ME` is a key the record is GENERATED from
   — 306 references — so a second member sees Ines's record with their name on
   the rail.* **A product that discloses its own incompleteness is the
   deliverable; one that hides it is a lie with a session table.**         */
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { H, Panel } from "@/components/prim";
import { Avatar } from "@/components/Picture";
import { MEMBERS, MEMBER_BY_HANDLE, ME } from "@/lib/seed";
import { sql } from "@/lib/db/pg";
import { hydrate } from "@/lib/db/members";
import { SURFACE_HUE } from "@/lib/palette";
import { open, COOKIE, TTL_DAYS } from "@/lib/db/session";

export const metadata = pageMeta("welcome");
export const dynamic = "force-dynamic";

export default async function Enter({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const to = typeof sp.to === "string" ? sp.to : "/";

  /* ─── ROUND 22 · E1 · THE DOOR LISTS THE MEMBERS THE TABLE HOLDS ──────────
     ⛔ **IT LISTED THE GENERATED RECORD, SO A MEMBER CREATED AT THE DOOR COULD
     NOT COME BACK THROUGH IT.** *`open(handle)` has always read the table —
     `D4` wrote it that way — and the LIST was the half still reading the
     fixture.* **`E1`'s checker is "close the context, reopen, sign in, assert
     it is the same member", and that sentence was unreachable.**
     ⚑ **And it falls back to the generated record rather than failing**, which
     is the ruling `D3` took for the Wire and `E2` will take for the resolver:
     a door that 500s because a migration has not run is worse than a door
     listing 65 members it can still name. */
  /* ⛔ ROUND 22 · E2 · AND THE NAMES COME FROM THE RESOLVER. Without this the
     door lists a member it cannot name — which `E1` handled by printing the
     handle and `E2` fixes properly. */
  await hydrate();
  let roll = MEMBERS.map((m) => m.handle);
  try {
    const rows = await sql<{ label: string }>(`select label from members order by label`);
    /* ⛔ THE PROTAGONIST LEADS, AND `npm run job` IS WHY THIS LINE EXISTS.
       Ordering by label alphabetically pushed `ME` off the first screen at 390
       — and `ME` is the one member whose record this generated product can
       actually show you, which is why `D4` gave them the brand fill and made
       them this door's primary action. **The gate caught a primary action that
       had quietly moved below the fold on a surface I changed for an unrelated
       reason.** */
    if (rows.length) roll = [
      ...rows.filter((r) => r.label === ME).map((r) => r.label),
      ...rows.filter((r) => r.label !== ME).map((r) => r.label),
    ];
  } catch { /* the fixture, named below rather than silently */ }

  async function signIn(form: FormData) {
    "use server";
    const handle = String(form.get("handle") ?? "");
    const token = await open(handle);
    if (!token) return;
    (await cookies()).set(COOKIE, token, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: TTL_DAYS * 86400,
    });
    redirect(String(form.get("to") ?? "/"));
  }

  return (
    <Shell title="Sign in" hue={SURFACE_HUE.record}>
      <div style={{ display: "grid", gap: 20, paddingTop: 6 }}>
        <H level={2} /* ⛔ `walk` rule 20: "a row in a table, NOT a token in your browser" is an
           inverted negation — the shape `VOICE.md` names as the machine's. It
           says the positive thing, and the consequence, which is the part a
           member can act on. */
        sub={`All ${roll.length} of them. Your session is a row in a table, so signing out deletes it everywhere.`}>
          The members who exist
        </H>

        {/* ⛔ THE BOUNDARY, ON SCREEN, BEFORE THE CHOICE RATHER THAN AFTER IT. */}
        <Panel>
          <p className="en-warn">
            <b>The record still has one protagonist.</b> <code className="fig">ME</code> is not a
            label — it is the key the seeded record is generated from, and it decides which rooms you
            are in, which requests are addressed to you and which jobs are yours to finish.{" "}
            <b>Signing in as anybody but {ME} shows you {ME}&rsquo;s record with your name on it.</b>{" "}
            That is a boundary of the generated record and not of the session, and it is written here
            rather than discovered.
          </p>
        </Panel>

        <form action={signIn} className="en-list">
          <input type="hidden" name="to" value={to} />
          {/* ⛔ ALL OF THEM. The first draft sliced to 24 and the viewer gate failed
              on `bea`, who is 25th — a list that hides members on a door whose
              whole job is choosing one. */}
          {/* ⛔ ROUND 21 · D4 · THE PROTAGONIST WEARS THE BRAND, and it is the
              honest primary rather than a decorated one: `ME` is the one member
              whose record this generated product can actually show you, which
              the panel above says in words. `npm run job` caught that nothing
              here carried it. ⚑ And a JSX comment cannot be the direct child of
              a `map` returning `(` — it is an expression position, not a
              children one, which cost one build. */}
          {roll.map((h) => {
            const m = MEMBER_BY_HANDLE[h];
            return (
              <button key={h} name="handle" value={h} type="submit"
                className="en-who" data-me={h === ME ? "" : undefined}>
                <Avatar handle={h} size={32} />
                <span>
                  {/* ⛔ ROUND 22 · E1 · A MEMBER WHO JOINED AT THE DOOR HAS AN ID
                      AND A LABEL AND NOTHING ELSE — `D1` moved identity and no
                      attributes. Their handle IS their name here, and saying so
                      beats printing "undefined" or hiding them from the list
                      they were just added to. `E2` moves the attributes. */}
                  <b>{m?.name ?? `@${h}`}</b>
                  <i className="fig">@{h}{h === ME ? " · the protagonist" : m ? "" : " · joined here, nothing else known yet"}</i>
                </span>
              </button>
            );
          })}
        </form>
      </div>
    </Shell>
  );
}
