import Link from "next/link";
import { Monolith } from "@/components/Monolith";
import { Assembly } from "@/components/Assembly";
import { MarkGrid } from "@/components/Mark";
import { Icon } from "@/components/icons";
import { BRICKS, MEMBERS, SOCIETIES } from "@/lib/seed";
import { edges } from "@/lib/network";
import { DOMAINS } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, money } from "@/lib/fmt";
import { BRICK_STATES } from "@/lib/types";

export const dynamic = "force-dynamic";

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* THE FRONT FACE — what a stranger sees before they have an account.
   This is the one surface where spectacle is the correct answer, and nothing
   about the product's restraint inside applies here. A landing page is visited
   once and has to decide somebody.

   Research, all opened:
     Suno (refero style 9844e7bf, screen b7dd2a48) — a full-bleed dark hero on a
       grainy neon haze, enormous centred display type, tilted cards floating at
       the edges, one vivid gradient as the brightest object, a grey logo wall
       along the bottom.
     Lusion (15c1f822) — 3D abstract forms contained in a rounded media frame
       rather than bled, display type at 144px on a 0.9 line, one vivid accent.
     OHZI (7524da9c) — an emissive monolith on a near-black void behind centred
       type, and a ghost-outlined action with no fill.
     Desktop.fm (5b70f172) — a single vivid light streak across a glossy object
       instead of a glow field.
     Krea (3a63b3fa) — restrained terminal luxury: near-black, luminous white
       type, very subtle separations.

   The one mechanism is the assembly: bricks scattered in the void converge,
   scroll-driven, and resolve into the mark. */

export default function Welcome() {
  const settled = BRICKS.filter((b) => b.state === "settled");
  const open = BRICKS.filter((b) => b.state === "open");
  const paid = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const E = edges();
  const people = MEMBERS.filter((m) => !m.removed).length;

  const flow = BRICK_STATES.slice(0, 5).map((st) => ({
    st, hue: STATE_HUE[st], n: BRICKS.filter((b) => b.state === st).length,
  }));

  const refusals = [
    { t: "You cannot close a job alone", d: "Two ticks close it — the holder that it was handed over as agreed, the issuer that it works. Neither side can tick for the other." },
    { t: "A machine never concludes", d: "Automatic checks restrict, flag and queue. Removing a member and releasing held money are decisions a person takes, on a row that cannot be deleted." },
    { t: "Money buys capacity, never position", d: "No match, search result or board moves because somebody paid. No category opens." },
    { t: "A thin record is not priced", d: "Under nine settlements a field is marked thin and left blank rather than given a number nobody can stand behind." },
  ];

  return (
    <div style={{ background: "var(--color-paper)", minHeight: "100dvh" }}>
      {/* ── the bar ─────────────────────────────────────────────────────── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 40, background: "var(--color-paper)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 16, padding: "14px clamp(16px, 4vw, 44px)",
      }}>
        <Link href="/welcome" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <MarkGrid size={30} n={2} filled={[0, 3]} />
          <span className="display" style={{ fontSize: 18, letterSpacing: "-0.045em" }}>Pantara</span>
        </Link>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link href="/" style={{ fontSize: 13.5, fontWeight: 600, color: "var(--color-ink-2)", padding: "0 6px" }}>Sign in</Link>
          <Link href="/onboarding">
            <span style={{
              display: "grid", placeItems: "center", height: 38, padding: "0 18px", borderRadius: 12,
              background: "var(--color-ink)", color: "var(--color-paper)", fontSize: 13.5, fontWeight: 700,
            }}>Join</span>
          </Link>
        </div>
      </header>

      <div style={{ padding: "0 clamp(10px, 2.2vw, 22px) 22px", display: "grid", gap: 22 }}>

        {/* ── the hero ──────────────────────────────────────────────────── */}
        <section style={{
          position: "relative", borderRadius: "var(--r-room)", overflow: "hidden",
          background: "var(--color-brand-deep)", color: "var(--color-oink)",
          minHeight: "min(88dvh, 820px)", display: "grid", placeItems: "center",
          padding: "clamp(40px, 7vw, 96px) clamp(20px, 4vw, 64px)",
        }}>
          <div aria-hidden style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 0.62 }}>
            <Monolith size={1100} count={17} />
          </div>
          <span aria-hidden style={{
            position: "absolute", inset: 0,
            background: "radial-gradient(70% 58% at 50% 46%, rgba(22,12,39,.95) 0%, rgba(22,12,39,.82) 46%, rgba(22,12,39,.2) 82%)",
          }} />

          <div style={{ position: "relative", display: "grid", gap: 26, justifyItems: "center", textAlign: "center", maxWidth: 1180 }}>
            <span className="arrive" style={{
              display: "inline-flex", alignItems: "center", gap: 9, height: 32, padding: "0 15px",
              borderRadius: 10, background: "rgba(255,255,255,.1)", fontSize: 12.5, fontWeight: 650,
            }}>
              <span style={{ width: 5, height: 5, borderRadius: 2, background: "var(--color-verified)" }} />
              {settled.length.toLocaleString("en-GB")} jobs both parties ticked
            </span>

            <h1 className="display display-tight arrive" style={{ fontSize: "clamp(40px, 7.4vw, 108px)", ["--delay" as string]: "60ms" }}>
              Say what you want.<br />
              Take what you want.<br />
              <span style={{ color: "var(--color-brand)" }}>Achieve anything you want.</span>
            </h1>

            <p className="arrive" style={{ fontSize: "clamp(16px, 1.7vw, 20px)", color: "var(--color-oink-2)", lineHeight: 1.45, maxWidth: "52ch", ["--delay" as string]: "110ms" }}>
              A market where every job carries a price, a deadline and a name — and nothing counts
              until the other party ticks it too.
            </p>

            <div className="arrive" style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "150ms" }}>
              <Link href="/onboarding">
                <span style={{
                  display: "grid", placeItems: "center", height: 52, padding: "0 30px", borderRadius: 15,
                  background: "linear-gradient(100deg, var(--color-brand), #ff7a3d)", color: "#fff",
                  fontSize: 16, fontWeight: 700,
                }}>Start with six answers</span>
              </Link>
              <Link href="/">
                <span style={{
                  display: "grid", placeItems: "center", height: 52, padding: "0 26px", borderRadius: 15,
                  border: "1.5px solid rgba(255,255,255,.32)", color: "var(--color-oink)",
                  fontSize: 16, fontWeight: 650,
                }}>Look around first</span>
              </Link>
            </div>

            <div className="arrive" style={{ display: "flex", gap: "clamp(24px, 5vw, 64px)", flexWrap: "wrap", justifyContent: "center", paddingTop: 10, ["--delay" as string]: "190ms" }}>
              {[
                { v: mfig(paid), l: "settled and paid" },
                { v: String(open.length), l: "jobs open right now" },
                { v: String(people), l: "people with a record" },
                { v: String(E.length), l: "confirmed working lines" },
              ].map((x) => (
                <span key={x.l} style={{ display: "grid", gap: 3, justifyItems: "center" }}>
                  <span className="fig" data-figure={x.v} style={{ fontSize: "clamp(24px, 2.6vw, 34px)", fontWeight: 800, letterSpacing: "-0.04em" }}>{x.v}</span>
                  <span style={{ fontSize: 12.5, color: "var(--color-oink-3)" }}>{x.l}</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── the assembly ──────────────────────────────────────────────── */}
        <Assembly>
          <div style={{ display: "grid", gap: 16, justifyItems: "center" }}>
            <h2 className="display display-tight" style={{ fontSize: "clamp(28px, 4.2vw, 62px)" }}>
              Separate pieces of work,<br />confirmed, becoming one thing.
            </h2>
            <p style={{ fontSize: "clamp(15px, 1.5vw, 18px)", color: "var(--color-oink-2)", lineHeight: 1.45, maxWidth: "46ch" }}>
              Every brick is a job with a price, a deadline and a test. Finish it, and the person who
              asked for it ticks that it works. That row is yours for good.
            </p>
          </div>
        </Assembly>

        {/* ── how a job travels ─────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 18, padding: "clamp(28px, 5vw, 64px) clamp(6px, 2vw, 24px)" }}>
          <h2 className="display" style={{ fontSize: "clamp(28px, 4vw, 54px)", textAlign: "center" }}>How a job travels</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            {flow.map((f, i) => (
              <div key={f.st} className="arrive" style={{
                background: f.hue.room, color: f.hue.deep, borderRadius: "var(--r-card)", padding: 22,
                display: "grid", gap: 12, alignContent: "space-between", minHeight: 180,
                ["--delay" as string]: `${i * 60}ms`,
                ["--room-ink-2" as string]: `color-mix(in srgb, ${f.hue.deep} 74%, ${f.hue.room})`,
              }}>
                <span style={{ width: 30, height: 30, borderRadius: 9, background: f.hue.solid, color: "#fff", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 800 }} className="fig">{i + 1}</span>
                <div style={{ display: "grid", gap: 5 }}>
                  <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.026em" }}>{f.hue.label}</span>
                  <span className="fig" style={{ fontSize: 13, color: "var(--room-ink-2)" }}>{f.n.toLocaleString("en-GB")} right now</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── what it refuses ───────────────────────────────────────────── */}
        <section style={{
          background: "var(--color-surface)", borderRadius: "var(--r-room)",
          padding: "clamp(30px, 5vw, 68px) clamp(20px, 4vw, 56px)", display: "grid", gap: 24,
        }}>
          <div style={{ display: "grid", gap: 10, maxWidth: 680 }}>
            <h2 className="display" style={{ fontSize: "clamp(28px, 4vw, 54px)" }}>What it refuses to do</h2>
            <p style={{ fontSize: 16, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
              The refusals are the product. Everything else follows from them.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {refusals.map((r, i) => (
              <div key={r.t} className="arrive" style={{
                padding: 22, borderRadius: "var(--r-card)", background: "var(--color-paper)",
                display: "grid", gap: 9, alignContent: "start", ["--delay" as string]: `${i * 50}ms`,
              }}>
                <span style={{ width: 26, height: 26, borderRadius: 8, background: "var(--color-ink)", color: "var(--color-paper)", display: "grid", placeItems: "center" }}>
                  <Icon name="close" size={14} />
                </span>
                <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.024em", lineHeight: 1.28 }}>{r.t}</span>
                <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", lineHeight: 1.5 }}>{r.d}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── the fields ────────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 18, padding: "clamp(24px, 4vw, 52px) clamp(6px, 2vw, 24px)" }}>
          <h2 className="display" style={{ fontSize: "clamp(26px, 3.4vw, 44px)", textAlign: "center" }}>
            Twelve fields, each priced on its own record
          </h2>
          <div className="noscroll fade-x" data-scroller style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4, paddingRight: 30 }}>
            {DOMAINS.map((d, i) => {
              const h = DOMAIN_HUE[d.id];
              const n = open.filter((b) => b.domain === d.id).length;
              return (
                <span key={d.id} className="arrive" style={{
                  flex: "0 0 auto", background: h.room, color: h.deep, borderRadius: 16,
                  padding: "16px 20px", display: "grid", gap: 6, minWidth: 190,
                  ["--delay" as string]: `${Math.min(i * 30, 200)}ms`,
                  ["--room-ink-2" as string]: `color-mix(in srgb, ${h.deep} 74%, ${h.room})`,
                }}>
                  <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{d.name}</span>
                  <span style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                    <span className="fig" data-figure={String(n)} style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.035em" }}>{n}</span>
                    <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>open now</span>
                  </span>
                </span>
              );
            })}
          </div>
        </section>

        {/* ── the close ─────────────────────────────────────────────────── */}
        <section style={{
          position: "relative", overflow: "hidden", borderRadius: "var(--r-room)",
          background: "var(--color-brand-deep)", color: "var(--color-oink)",
          padding: "clamp(44px, 7vw, 104px) clamp(20px, 4vw, 56px)",
          display: "grid", placeItems: "center", textAlign: "center",
        }}>
          <span aria-hidden style={{ position: "absolute", right: "-8%", top: "-30%", width: "56%", opacity: 0.5 }}>
            <Monolith size={620} count={11} />
          </span>
          <div style={{ position: "relative", display: "grid", gap: 22, justifyItems: "center", maxWidth: 760 }}>
            <h2 className="display display-tight" style={{ fontSize: "clamp(32px, 5.6vw, 78px)" }}>
              Six answers, and none<br />of them are decoration.
            </h2>
            <p style={{ fontSize: 16.5, color: "var(--color-oink-2)", lineHeight: 1.45, maxWidth: "46ch" }}>
              Each one is a field something later reads: what you are shown, which doors you clear,
              how you settle.
            </p>
            <Link href="/onboarding">
              <span style={{
                display: "grid", placeItems: "center", height: 54, padding: "0 32px", borderRadius: 16,
                background: "linear-gradient(100deg, var(--color-brand), #ff7a3d)", color: "#fff",
                fontSize: 16.5, fontWeight: 700,
              }}>Join Pantara</span>
            </Link>
          </div>
        </section>

        <footer style={{
          display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap",
          padding: "18px clamp(6px, 2vw, 24px) 8px", alignItems: "center",
        }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <MarkGrid size={22} n={2} filled={[0, 3]} />
            <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
              {SOCIETIES.length} rooms · {DOMAINS.filter((d) => d.open).length} fields open at launch
            </span>
          </span>
          <span style={{ display: "flex", gap: 16 }}>
            <Link href="/trust" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>Trust &amp; safety</Link>
            <Link href="/consensus" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>What things cost</Link>
            <Link href="/premium" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>Plans</Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
