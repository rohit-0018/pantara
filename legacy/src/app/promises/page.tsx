/* ─── ROUND 27 · K4 · WHAT THIS PRODUCT SAYS IT IS ─────────────────────────

   > # ⛔ **THE ROW'S LIMIT, AND IT IS THE SHAPE OF THE PAGE: "IT DOES NOT WRITE THE LEGAL TEXT."**
   > **"It builds the surfaces and marks them plainly as awaiting his lawyer's
   > words. A placeholder that says so is honest; invented terms are not."**

   ⛔ **ONE ROUTE, TWO DOCUMENTS, AND THAT IS A DECISION RATHER THAN A
   SHORTCUT.** *`/promises?d=terms` and `/promises?d=held`. **Refero `07a5ea39`
   (Twitch) puts a document SWITCHER in a third column, and a switcher is a menu
   for a list of two** — so the two documents are two chips on one rail, which
   is the same affordance without the column.*

   ── THE COMPOSITION · `notes/promises-sources.md` ──────────────────────────

   > **Refero `52c2dd8e` (Shopify, *Terms of Service*) — the image opened.**
   > ⛔ **THE CONTENTS IS A RAIL, NOT A LIST AT THE TOP.** *A legal document is
   > read by people looking for ONE clause, and a table of contents that scrolls
   > away with the text is a table of contents for the first screen only.*
   > **"Last updated" is the first line of the document, not a footnote** — for
   > terms, WHEN is the second most important fact after WHAT. **And the
   > document sits on its own ground**, because it is a different kind of thing
   > from the product around it.
   > ⛔ **REFUSED: the dark marketing band.** §④.

   ⛔ **NO MOTION.** *`STILL.md`. A member looking for the clause about their own
   money is the last reader who should wait for an animation.*         */
import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { H, Label, Panel, Btn, Refusal } from "@/components/prim";
import { TERMS, HELD, type Clause } from "@/lib/promises";
import { NOW } from "@/lib/taxonomy";
import { date } from "@/lib/fmt";
import { wayTo } from "@/lib/way";
import { viewer } from "@/lib/db/session";

export const metadata = pageMeta("promises");
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;

const DOCS = [
  { id: "terms", name: "What we promise", sub: "The terms this platform is used under", rows: TERMS },
  { id: "held", name: "What we hold", sub: "What this platform knows about you, and who else sees it", rows: HELD },
];

function Section({ c, signedIn }: { c: Clause; signedIn: boolean }) {
  return (
    <section id={c.id} style={{ display: "grid", gap: 8, scrollMarginTop: 84 }}>
      <H level={3}>{c.name}</H>
      {c.standing === "stated" ? (
        <>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--color-ink-2)", maxWidth: "68ch" }}>{c.says}</p>
          {c.seen && (
            <Link href={wayTo(c.seen.href, signedIn)} className="pr-seen">
              It is on {c.seen.at} — go and look
            </Link>
          )}
        </>
      ) : (
        /* ⛔ AN UNWRITTEN CLAUSE IS NOT SET IN THE SAME TYPE AS A WRITTEN ONE.
            *A page where half the sections are real and half are placeholders,
            all looking alike, is worse than a page with no sections at all.* */
        <Refusal label="Not written yet, and not by a builder">{c.missing}</Refusal>
      )}
    </section>
  );
}

export default async function Promises({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 32 · P1 · THIS PAGE IS PUBLIC, SO THERE MAY BE NOBODY. *A member
     goes straight to the place; a stranger goes to the door carrying it.*
     `lib/way.ts` is the one home for the decision. */
  const signedIn = !!(await viewer());
  const sp = await searchParams;
  const which = one(sp, "d") === "held" ? "held" : "terms";
  const doc = DOCS.find((d) => d.id === which)!;
  const open = doc.rows.filter((r) => r.standing === "awaiting").length;

  return (
    <Shell title="What we promise" sub="Pantara">
      <div className="pr">
        <div className="pr-rail">
          {/* ⛔ TWO CHIPS, NOT A THIRD COLUMN — see the header. */}
          <div className="pr-docs">
            {DOCS.map((d) => (
              <Link key={d.id} href={`/promises?d=${d.id}`} className="pr-doc" data-on={d.id === which ? "" : undefined}>
                {d.name}
              </Link>
            ))}
          </div>
          <Label>Contents</Label>
          {/* ⛔ REFERO `52c2dd8e`: A LEGAL DOCUMENT IS READ BY PEOPLE LOOKING FOR
              ONE CLAUSE, so the contents is a rail that stays. */}
          <nav className="pr-toc">
            {doc.rows.map((r) => (
              <a key={r.id} href={`#${r.id}`} data-open={r.standing === "awaiting" ? "" : undefined}>
                {r.name}
              </a>
            ))}
          </nav>
          <span className="pr-note">
            {open} of {doc.rows.length} {open === 1 ? "section is" : "sections are"} not written yet. Each one says
            what is missing and whose it is.
          </span>
        </div>

        <div className="pr-doc-body">
          <Panel>
            <div style={{ display: "grid", gap: 22 }}>
              {/* ⛔ REFERO `52c2dd8e`: "LAST UPDATED" IS THE FIRST LINE. */}
              <div style={{ display: "grid", gap: 6 }}>
                <span className="pr-when">Last changed {date(NOW)}</span>
                <H level={2}>{doc.sub}</H>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--color-ink-2)", maxWidth: "68ch" }}>
                  Every section below is one of two things and says which: something this platform
                  already does, described from the code that does it — or a hole with a name on it.
                  <b> Nothing here was written to look like a legal document.</b>
                </p>
              </div>
              {doc.rows.map((r) => <Section key={r.id} c={r} signedIn={signedIn} />)}
            </div>
          </Panel>

          <div className="pr-out">
            <Btn href="/help" tone="brand" size="sm">Something is wrong and I need a person</Btn>
            <Btn href="/welcome" size="sm">What Pantara is</Btn>
          </div>
        </div>
      </div>
    </Shell>
  );
}
