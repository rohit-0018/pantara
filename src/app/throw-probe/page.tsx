/* ⛔ ROUND 30 · M2 · A DELIBERATE THROW, SO THE BOUNDARY CAN BE DRIVEN.
   > *The row: "driven against a production build, because the dev overlay masks
   > a boundary — force a missing page, a thrown page and a thrown root layout,
   > and read what the member sees."*
   ⚑ **IT THROWS ONLY WHEN ASKED**, so the route exists at all times and the
   drive does not depend on a file being added and removed around it — which is
   what `npm run red` had to do and why it refuses a dirty tree.
   ⛔ *`x-pantara-throw: root` is read by `app/layout.tsx`, which is the only way
   to reach `global-error.tsx`: a throw in a PAGE is caught by `error.tsx` one
   level down.*
   ⚑ **AND THE FOLDER IS NOT CALLED `_throw`, WHICH IS WHAT I NAMED IT FIRST.**
   *Next treats a `_`-prefixed folder as a PRIVATE folder and opts it out of
   routing entirely — so the route answered 404 and read exactly like a route
   that was not public yet.* */
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Throw({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  /* ⛔ THE MISSING CASE LIVES HERE TOO, AND THE REASON IS A CONSTRAINT WORTH
     KNOWING: **no gate that signs in through the door can run against a
     PRODUCTION build.** *`lib/db/mail.ts:38` — `shipping()` is `NODE_ENV ===
     "production"`, and in production nothing is sent and the act refuses by
     name, because no provider is configured. So `.data/last-code.json` is never
     written and `_base.mjs`'s `signIn` cannot complete.* **`scripts/broke.mjs`
     therefore needs all three cases on a PUBLIC route, and this is the third.**
     ⚑ *It calls the same `notFound()` the thirteen real routes call.* */
  if (sp.missing === "1") notFound();
  if (sp.go === "1") throw new Error("a deliberate throw, so the page boundary can be driven");
  /* ⛔ ROUND 33 · IT HAS A ROW IN `SCREENS.md` NOW, AND THE ROW IS A CLAIM.
     *`npm run job` listed this route under "no row in SCREENS.md" — a route the
     tree serves that has never declared its job — and round 30 added the route
     without one. `scripts/_screens.mjs` exists because `job` held 29 routes and
     `SCREENS.md` held 29 rows against a tree of 35: **they agreed, and their
     agreement hid every screen they both left out**.*
     ⚑ **So the page now says what the row says: what it is, what each query
     does, and a way back** — and no figure, because a probe carrying a number
     would be a surface asserting something about the record. */
  return (
    <main style={{ padding: 40, display: "grid", gap: 14, maxWidth: "60ch" }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>What this page is</h1>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55 }}>
        Not a product surface. It exists so the two error boundaries can be driven, and it is
        reached by a gate with a query string rather than by anybody from a link.
      </p>
      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.7 }}>
        <li><code>?go=1</code> throws, so <code>error.tsx</code> catches it</li>
        <li><code>?missing=1</code> calls <code>notFound()</code>, so <code>not-found.tsx</code> renders</li>
        <li>no query — this page, which throws nothing</li>
      </ul>
      <a href="/" style={{ fontSize: 13, fontWeight: 600 }}>Back to where the work is</a>
    </main>
  );
}
