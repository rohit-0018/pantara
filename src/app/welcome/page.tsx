import Link from "next/link";
import { MarkGrid } from "@/components/Mark";
import { Icon } from "@/components/icons";
import { Assembly } from "@/components/Assembly";
import { BRICKS, MEMBERS, MEMBER_BY_HANDLE, SOCIETIES } from "@/lib/seed";
import { edges } from "@/lib/network";
import { DOMAINS, DOMAIN_BY_ID, NOW, DAY } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, money, date } from "@/lib/fmt";
import { BRICK_STATES } from "@/lib/types";

export const dynamic = "force-dynamic";
const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ── THE FRONT FACE, REBUILT FROM THE REFERENCES ────────────────────────────
   He said the last one read as generated and was not built from refero. He was
   right about the method: I took the STYLE DESCRIPTIONS and approximated a mood
   in code. This one takes STRUCTURE from screens that were opened.

     HBO Max (refero screen 1ebc6639) — the whole composition: a full-bleed
       field tiled from THE PRODUCT'S OWN CONTENT, darkened under a scrim, copy
       left-aligned and vertically centred over it, one ghost outline button,
       nav reduced to two corners. Taken directly. The only change is what the
       tiles are: here every one is a real job from the record.
     Superlative (style 4ee42a45) — the system: #141414 canvas, #232323 panels,
       a CONDENSED UPPERCASE display cut with 0.08em tracking, ghost buttons
       with a 1px border and SQUARE corners, Signal Orange #e66f27 permitted
       ONLY as an indicator and never as a fill, no gradients anywhere, no
       shadows, 60px between sections.
     Elementor (style 86351665) — surface inversion instead of elevation:
       the page alternates black and off-white bands, and hierarchy comes from
       flipping the ground rather than lifting a card.

   Everything the last version had that came from me rather than a reference is
   gone: the haze, the floating monolith behind the hero, the gradient pills,
   the centred stack. */

export default function Welcome() {
  const settled = BRICKS.filter((b) => b.state === "settled");
  const open = BRICKS.filter((b) => b.state === "open");
  const paid = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const E = edges();
  const people = MEMBERS.filter((m) => !m.removed).length;

  /* The field: real jobs, newest first, enough to tile a screen. */
  const field = [...BRICKS]
    .sort((a, z) => z.postedAt - a.postedAt)
    .slice(0, 72);

  const flow = BRICK_STATES.slice(0, 5).map((st) => ({
    st, hue: STATE_HUE[st], n: BRICKS.filter((b) => b.state === st).length,
  }));

  const refusals = [
    ["You cannot close a job alone", "Two ticks close it — the holder that the work was handed over as agreed, the issuer that it works. Neither side can tick for the other, and there is no third party to appeal to."],
    ["A machine never concludes", "Automatic checks restrict, flag and queue. Removing a member and releasing held money are decisions a person takes, on a row that cannot be deleted."],
    ["Money buys capacity, never position", "No match, search result or board moves because somebody paid. No category opens."],
    ["A thin record is not priced", "Under nine settlements a field is marked thin and left blank rather than given a number nobody can stand behind."],
  ];

  return (
    <div className="front" style={{ background: "#141414", color: "#fff", minHeight: "100dvh" }}>

      {/* ── nav: two corners, not a bar (HBO) ──────────────────────────── */}
      <header style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 20,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "22px clamp(18px, 4vw, 52px)",
      }}>
        <Link href="/welcome" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <MarkGrid size={26} n={2} filled={[0, 3]} />
          <span className="sl-label" style={{ fontSize: 14 }}>Pantara</span>
        </Link>
        <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
          <Link href="/" className="sl-label" style={{ fontSize: 12.5, color: "#8c8c8c" }}>Sign in</Link>
          <Link href="/onboarding" className="sl-ghost" style={{ color: "#fff", padding: "11px 22px" }}>
            <span className="sl-label" style={{ fontSize: 12.5 }}>Join</span>
          </Link>
        </div>
      </header>

      {/* ── the hero: the record itself, tiled, under a scrim ───────────── */}
      <section style={{ position: "relative", minHeight: "100dvh", overflow: "hidden", display: "grid", alignItems: "center" }}>
        <div aria-hidden className="sl-field" style={{
          position: "absolute", inset: "-4% -2%",
          display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
          gap: 10, alignContent: "start",
        }}>
          {field.map((b) => {
            const h = DOMAIN_HUE[b.domain];
            const gbp = totalGbp(b.consideration);
            return (
              <span key={b.code} style={{
                background: h.room, color: h.deep, borderRadius: 14, padding: 14,
                display: "grid", gap: 7, alignContent: "start", height: 132,
              }}>
                <span className="fig" style={{ fontSize: 10.5, fontWeight: 700, color: `color-mix(in srgb, ${h.deep} 62%, ${h.room})` }}>{b.code}</span>
                <span style={{ fontSize: 12.5, fontWeight: 650, lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.title}</span>
                <span className="fig" style={{ fontSize: 13, fontWeight: 800, marginTop: "auto" }}>{mfig(gbp)}</span>
              </span>
            );
          })}
        </div>
        <span aria-hidden style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(90deg, #141414 0%, rgba(20,20,20,.97) 38%, rgba(20,20,20,.83) 66%, rgba(20,20,20,.9) 100%), linear-gradient(0deg, #141414 0%, rgba(20,20,20,.55) 16%, rgba(20,20,20,0) 34%), linear-gradient(180deg, rgba(20,20,20,.86) 0%, rgba(20,20,20,.4) 6%, rgba(20,20,20,0) 13%)",
        }} />

        <div style={{ position: "relative", padding: "0 clamp(18px, 4vw, 52px)", maxWidth: 1330 }}>
          <span className="sl-label arrive" style={{ fontSize: 12.5, color: "#e66f27", display: "block", marginBottom: 20 }}>
            {settled.length.toLocaleString("en-GB")} jobs · both parties ticked every one
          </span>
          <h1 className="sl-display arrive" style={{ fontSize: "clamp(38px, 6.4vw, 88px)", ["--delay" as string]: "60ms", marginBottom: 26 }}>
            Say what you want.<br />Take what you want.<br />Achieve anything you want.
          </h1>
          <p className="arrive" style={{ fontSize: "clamp(15px, 1.5vw, 18px)", color: "#8c8c8c", lineHeight: 1.5, maxWidth: "46ch", marginBottom: 34, ["--delay" as string]: "100ms" }}>
            A market where every job carries a price, a deadline and a name — and nothing counts
            until the other party ticks it too.
          </p>
          <div className="arrive" style={{ display: "flex", gap: 14, flexWrap: "wrap", ["--delay" as string]: "140ms" }}>
            <Link href="/onboarding" className="sl-ghost" style={{ color: "#fff" }}>
              <span className="sl-label" style={{ fontSize: 15 }}>Start with six answers</span>
            </Link>
            <Link href="/" className="sl-ghost" style={{ color: "#8c8c8c" }}>
              <span className="sl-label" style={{ fontSize: 15 }}>Look around first</span>
            </Link>
          </div>
        </div>

        {/* the indicator strip — Signal Orange doing the one job it is allowed */}
        <div style={{
          position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 2,
          borderTop: "1px solid #232323", background: "#141414",
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
        }}>
          {[
            { v: mfig(paid), l: "settled and paid" },
            { v: String(open.length), l: "open right now" },
            { v: String(people), l: "with a record" },
            { v: String(E.length), l: "confirmed lines" },
          ].map((x, i) => (
            <span key={x.l} style={{
              padding: "18px clamp(18px, 4vw, 52px)", display: "grid", gap: 5,
              borderLeft: i ? "1px solid #232323" : undefined,
            }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 5, height: 5, background: "#e66f27" }} />
                <span className="fig" data-figure={x.v} style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>{x.v}</span>
              </span>
              <span className="sl-label" style={{ fontSize: 10.5, color: "#8c8c8c" }}>{x.l}</span>
            </span>
          ))}
        </div>
      </section>

      {/* ── the assembly, kept: it is the one mechanism, and it is real ──── */}
      <Assembly>
        <div style={{ display: "grid", gap: 18, justifyItems: "center" }}>
          <h2 className="sl-display" style={{ fontSize: "clamp(26px, 3.8vw, 56px)" }}>
            Separate pieces of work,<br />confirmed, becoming one thing
          </h2>
          <p style={{ fontSize: "clamp(14px, 1.4vw, 17px)", color: "#8c8c8c", lineHeight: 1.5, maxWidth: "44ch" }}>
            Every brick is a job with a price, a deadline and a test. Finish it, and the person who
            asked for it ticks that it works. That row is yours for good.
          </p>
        </div>
      </Assembly>

      {/* ── INVERSION: the off-white band (Elementor) ───────────────────── */}
      <section style={{ background: "#f6f4f2", color: "#141414", padding: "clamp(46px, 7vw, 92px) clamp(18px, 4vw, 52px)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gap: 44 }}>
          <div style={{ display: "grid", gap: 14, maxWidth: 720 }}>
            <span className="sl-label" style={{ fontSize: 12, color: "#8c8c8c" }}>How a job travels</span>
            <h2 className="sl-display" style={{ fontSize: "clamp(30px, 4.6vw, 64px)" }}>Five states, and no others</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 1, background: "#e4e3e2" }}>
            {flow.map((f, i) => (
              <div key={f.st} className="arrive" style={{
                background: "#f6f4f2", padding: "26px 22px", display: "grid", gap: 16,
                alignContent: "space-between", minHeight: 190, ["--delay" as string]: `${i * 55}ms`,
              }}>
                <span className="fig" style={{ fontSize: 12, color: "#8c8c8c" }}>0{i + 1}</span>
                <div style={{ display: "grid", gap: 8 }}>
                  <span className="sl-display" style={{ fontSize: 26 }}>{f.hue.label}</span>
                  <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
                    <span style={{ width: 5, height: 5, background: "#e66f27", alignSelf: "center" }} />
                    <span className="fig" data-figure={String(f.n)} style={{ fontSize: 15, fontWeight: 700 }}>{f.n.toLocaleString("en-GB")}</span>
                    <span style={{ fontSize: 12, color: "#8c8c8c" }}>right now</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── back to black: the refusals ─────────────────────────────────── */}
      <section style={{ padding: "clamp(46px, 7vw, 92px) clamp(18px, 4vw, 52px)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gap: 44 }}>
          <div style={{ display: "grid", gap: 14, maxWidth: 760 }}>
            <span className="sl-label" style={{ fontSize: 12, color: "#e66f27" }}>What it refuses to do</span>
            <h2 className="sl-display" style={{ fontSize: "clamp(30px, 4.6vw, 64px)" }}>The refusals are the product</h2>
            <p style={{ fontSize: 16, color: "#8c8c8c", lineHeight: 1.5 }}>Everything else follows from them.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 1, background: "#232323" }}>
            {refusals.map(([t, d], i) => (
              <div key={t} className="arrive" style={{
                background: "#141414", padding: "26px 24px", display: "grid", gap: 12,
                alignContent: "start", ["--delay" as string]: `${i * 55}ms`,
              }}>
                <span style={{ width: 22, height: 1, background: "#e66f27" }} />
                <span className="sl-display" style={{ fontSize: 21, lineHeight: 1.1 }}>{t}</span>
                <span style={{ fontSize: 13.5, color: "#8c8c8c", lineHeight: 1.55 }}>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── the fields, as a list rather than a card wall ───────────────── */}
      <section style={{ background: "#f6f4f2", color: "#141414", padding: "clamp(46px, 7vw, 92px) clamp(18px, 4vw, 52px)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gap: 34 }}>
          <div style={{ display: "grid", gap: 14, maxWidth: 720 }}>
            <span className="sl-label" style={{ fontSize: 12, color: "#8c8c8c" }}>Twelve fields</span>
            <h2 className="sl-display" style={{ fontSize: "clamp(30px, 4.6vw, 64px)" }}>Each priced on its own record</h2>
          </div>
          <div style={{ display: "grid" }}>
            {DOMAINS.map((d, i) => {
              const n = open.filter((b) => b.domain === d.id).length;
              return (
                <Link key={d.id} href="/" className="sl-row" style={{
                  display: "grid", gridTemplateColumns: "44px minmax(0,1fr) auto auto",
                  gap: 20, alignItems: "center", padding: "17px 4px",
                  borderTop: i ? "1px solid #e4e3e2" : "1px solid #141414",
                }}>
                  <span className="fig" style={{ fontSize: 12, color: "#8c8c8c" }}>{d.id}</span>
                  <span className="sl-display" style={{ fontSize: 22 }}>{d.name}</span>
                  <span style={{ fontSize: 13, color: "#8c8c8c", textAlign: "right" }} className="hide-sm">{d.open ? "open" : "not yet"}</span>
                  <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7, minWidth: 96, justifyContent: "flex-end" }}>
                    <span className="fig" data-figure={String(n)} style={{ fontSize: 18, fontWeight: 800 }}>{n}</span>
                    <span style={{ fontSize: 11.5, color: "#8c8c8c" }}>live</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── the close ───────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(56px, 9vw, 120px) clamp(18px, 4vw, 52px)", borderTop: "1px solid #232323" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto", display: "grid", gap: 30, justifyItems: "start" }}>
          <h2 className="sl-display" style={{ fontSize: "clamp(34px, 6vw, 88px)", maxWidth: "16ch" }}>
            Six answers, and none of them are decoration
          </h2>
          <p style={{ fontSize: 16.5, color: "#8c8c8c", lineHeight: 1.5, maxWidth: "48ch" }}>
            Each one is a field something later reads: what you are shown, which doors you clear,
            how you settle.
          </p>
          <Link href="/onboarding" className="sl-ghost" style={{ color: "#fff" }}>
            <span className="sl-label" style={{ fontSize: 16 }}>Join Pantara</span>
          </Link>
        </div>
      </section>

      <footer style={{
        borderTop: "1px solid #232323", padding: "22px clamp(18px, 4vw, 52px)",
        display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", alignItems: "center",
      }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <MarkGrid size={20} n={2} filled={[0, 3]} />
          <span className="sl-label" style={{ fontSize: 11, color: "#8c8c8c" }}>
            {SOCIETIES.length} rooms · {DOMAINS.filter((d) => d.open).length} fields open at launch
          </span>
        </span>
        <span style={{ display: "flex", gap: 22 }}>
          <Link href="/trust" className="sl-label" style={{ fontSize: 11, color: "#8c8c8c" }}>Trust</Link>
          <Link href="/consensus" className="sl-label" style={{ fontSize: 11, color: "#8c8c8c" }}>What things cost</Link>
          <Link href="/premium" className="sl-label" style={{ fontSize: 11, color: "#8c8c8c" }}>Plans</Link>
        </span>
      </footer>
    </div>
  );
}
