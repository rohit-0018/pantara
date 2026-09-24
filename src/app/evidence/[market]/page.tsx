import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Panel, Label, H, Btn } from "@/components/prim";
import { GeoFig } from "@/components/GeoFig";
import { Evidence } from "@/components/Evidence";
import { markets, BUSINESS, MEDIAN , geoSubject } from "@/lib/house";
import { youAre } from "@/lib/db/session";
import {
  observationsFor, promptsFor, bySurfaceFor, failuresFor, citationRateOf, rankOf,
  SURFACE_BY_ID, LANGUAGE, SCAN, READ_SURFACES,
} from "@/lib/geo/observe";
import { SURFACE_HUE } from "@/lib/palette";
import { compact } from "@/lib/fmt";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ market: string }> }) {
  const { market } = await params;
  const m = markets().find((x) => x.id === market);
  return { title: m ? `${m.name} · the answers · Pantara` : "Pantara" };
}

/* ─── ROUND 12 · G13 · THE FAR END OF THE WALK ───────────────────────────────

   ⛔ `BRIEF-12` G13's test, verbatim: *open the brick and walk backwards to the
   answers that did not mention you. If that walk breaks anywhere, it did not
   ship.* This surface is where the walk ends — the hundred and sixty answers a
   market's figure was counted from, each one readable.

   ⛔ COMPOSED FROM REFERO, IMAGES OPENED. `notes/geo-references.md` ④: Canva's
   design analytics puts the figure and the rows that make it in ONE stacked
   object, so the reader never holds a number in their head while they hunt for
   its rows. The modal is refused: analytics is a side errand there and the
   evidence is the subject here.

   ⛔ AND ITS `SCREENS.md` ROW WAS WRITTEN BEFORE THIS FILE EXISTED, which is
   `BRIEF-12` G22 — a surface built before its row is a surface typed from the
   data shape again. */
export default async function EvidencePage({ params }: { params: Promise<{ market: string }> }) {
  /* ⛔ ROUND 26 · K5 · THIS PAGE HAD NO VIEWER AND NO GATE. *Driven across every
     route as a member who has done nothing: "Named you 145", "where you land",
     "the categories you sell in" — the whole of a named business's GEO record,
     addressed to whoever opened it.* **`/seo` at least carried a banner saying
     the figures were a worked example; this one carried nothing.** */
  const you = await youAre();
  const S = geoSubject(you);
  const { market } = await params;
  const m = markets().find((x) => x.id === market);
  if (!m) notFound();

  const hue = SURFACE_HUE.seo;
  const rows = observationsFor(m.id, m.name, BUSINESS.name);
  const prompts = Object.fromEntries(promptsFor(m.id, m.name).map((p) => [p.id, p.text]));
  const surfaces = bySurfaceFor(m.id, m.name, BUSINESS.name);
  const failures = failuresFor(m.id, m.name, BUSINESS.name);
  const cited = citationRateOf(m.id, m.name, BUSINESS.name);
  const place = rankOf(m.id, m.name, BUSINESS.name);
  const short = m.visibility < MEDIAN;

  return (
    <Shell title={`${m.name} · the answers`} sub={BUSINESS.name} hue={hue} wide>
      <div style={{ display: "grid", gap: 24, paddingTop: 6 }}>
        {/* ⛔ ROUND 26 · K5 · AND IT SAYS SO ONCE, AT THE TOP, THE WAY `/seo`
            DOES. *A label that names its subject is the fix; a reader arriving
            on this page from a link still needs to be told, in a sentence, that
            the record is a named business's and not theirs.* */}
        {!S.yours && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "12px 17px", borderRadius: "var(--r-card)", background: hue.room, color: hue.deep,
          }}>
            <span style={{ fontSize: 13, fontWeight: 650 }}>
              These are {BUSINESS.name}&rsquo;s figures, not yours. House measures your own the same way.
            </span>
            <Btn href="/premium" size="sm" tone="brand">See what House opens</Btn>
          </div>
        )}

        <Doorway
          shape="doctrine"
          eyebrow={`${m.name} · ${LANGUAGE[m.id] ?? "en-GB"}`}
          icon="consensus"
          hue={hue}
          job={`${Math.round(m.visibility * 100)}%`}
          fact={`${m.reading.numerator} of the ${m.reading.denominator} answers that came back named ${BUSINESS.name}. ${m.reading.failed} never came back at all, so they are not in the bottom of that fraction. Read any of them below.`}
          state={[
            { figure: String(SCAN.calls), label: `questions asked, ${SCAN.prompts} of them against ${SCAN.surfaces} engines` },
            { figure: String(m.reading.failed), label: "never came back, and none of them is a zero" },
            { figure: place.value === null ? "—" : String(place.value), label: `where ${S.who} ${S.verb("land", "lands")}, averaged over the answers that named ${S.who}` },
            { figure: compact(m.searches), label: `monthly searches in the categories ${S.who} ${S.verb("sell", "sells")} in` },
          ]}
          actions={<>
            <Btn href={`/seo?preview=1#gap-${m.id}`} tone="brand">Turn it into work</Btn>
            <Btn href="/seo?preview=1" tone="ghost">Every market</Btn>
          </>}
        />

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub={`Not one of these questions names a brand. They are drawn from a governed list, frozen with a version, and read again unchanged at the retest — which is the only reason a second reading means anything.`}>
            Every answer, and what it said
          </H>
          <Evidence rows={rows} surfaces={SURFACE_BY_ID} brand={BUSINESS.name} prompts={prompts} yours={S.yours} />
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
          <Panel hue={hue}>
            <div style={{ display: "grid", gap: 11 }}>
              <Label tone={hue.deep}>Engine by engine</Label>
              {/* ⛔ G5 · AN API RESPONSE IS NOT CHATGPT'S INTERFACE, and the two
                  kinds never share a figure. The API rows report `not_tested`
                  and `GeoFig` prints a word for them rather than a number,
                  because an absent figure has no number to print. */}
              {surfaces.map((row) => (
                <span key={row.surface.id} style={{ display: "flex", alignItems: "baseline", gap: 10, justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 650, minWidth: 0 }}>
                    {row.surface.surfaceName}
                    <i style={{ display: "block", fontStyle: "normal", fontSize: 10, fontWeight: 500, color: "var(--room-ink-3)" }}>
                      {row.surface.provider} {row.surface.model} · {row.surface.collectionMethod}
                    </i>
                  </span>
                  <GeoFig point={row.point} tone={hue.deep} />
                </span>
              ))}
            </div>
          </Panel>

          <Panel tone="sunk">
            <div style={{ display: "grid", gap: 11 }}>
              <Label>What is not a number here</Label>
              <span style={{ display: "flex", alignItems: "baseline", gap: 10, justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, fontWeight: 650 }}>Answers that cited {S.who}</span>
                <GeoFig point={cited} />
              </span>
              <p style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{cited.why}</p>
              {failures.length > 0 && (
                <>
                  <span style={{ fontSize: 13, fontWeight: 650, marginTop: 4 }}>Never came back</span>
                  {failures.map((f) => (
                    <span key={f.status} style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--color-ink-2)" }}>
                      <span>{f.status}</span><b className="fig">{f.n}</b>
                    </span>
                  ))}
                  <p style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    None of these is a zero. They are out of the fraction, not at the bottom of it.
                  </p>
                </>
              )}
            </div>
          </Panel>
        </section>

        {short && (
          <p style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "74ch" }}>
            You are {Math.round((MEDIAN - m.visibility) * 100)} points under the median competitor here, which is{" "}
            <Link href={`/seo?preview=1#gap-${m.id}`} style={{ fontWeight: 650, textDecoration: "underline", textUnderlineOffset: 3 }}>
              {compact(Math.round(m.searches * (MEDIAN - m.visibility)))} searches a month
            </Link>{" "}
            you never appear in. {READ_SURFACES.length} engines were read to say so.
          </p>
        )}
      </div>
    </Shell>
  );
}
