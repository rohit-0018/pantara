import Link from "next/link";
import { Shell } from "./Shell";
import { Icon } from "./icons";
import { PRICE_OF } from "@/lib/pricing";

/* §W · a House place a member has not bought is not hidden — it is shown
   locked, for the same reason the switcher draws its locked stages: a
   progression you cannot see is a wall. What is withheld here is the DATA, not
   the description of it. */
export function HouseGate({
  name, hue, what, tier = "house",
}: { name: string; hue: { solid: string; room: string; deep: string }; what: string; tier?: "operator" | "house" }) {
  return (
    <Shell title={name} sub={tier === "house" ? "House only" : "Operator and above"} hue={hue} wide>
      <div style={{ display: "grid", gap: 22, paddingTop: 6 }}>
        <div style={{ borderRadius: "var(--r-room)", overflow: "hidden", background: hue.room, color: hue.deep }}>
          <div style={{ background: hue.solid, color: "#fff", padding: "13px clamp(20px, 3vw, 38px)", display: "flex", gap: 12, alignItems: "center" }}>
            <Icon name="premium" size={17} />
            <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase" }}>{tier === "house" ? "House only" : "Operator and above"}</span>
            <span className="fig" style={{ marginLeft: "auto", fontSize: 11.5, color: "rgba(255,255,255,.8)" }}>{PRICE_OF[tier].label}</span>
          </div>
          <div style={{ padding: "clamp(30px, 5vw, 62px) clamp(20px, 3vw, 38px)", display: "grid", gap: 22, maxWidth: 780 }}>
            <h1 className="display" style={{ fontSize: "clamp(32px, 5vw, 64px)", letterSpacing: "-0.04em", lineHeight: 1 }}>
              {name}
            </h1>
            <p style={{ fontSize: 17, lineHeight: 1.5, color: "var(--room-ink-2)" }}>
              Where you {what}. It is not on your plan, so the figures are not shown — but nothing about what
              it does is a secret, and you can read all of it before you decide.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/premium" style={{
                display: "inline-flex", alignItems: "center", gap: 10, height: 48, padding: "0 26px",
                borderRadius: "var(--r-pill)", background: hue.solid, color: "#fff", fontSize: 15, fontWeight: 700,
              }}>See what {tier === "house" ? "House" : "Operator"} opens <span aria-hidden>→</span></Link>
              <Link href="/analyst" style={{
                display: "inline-flex", alignItems: "center", height: 48, padding: "0 24px",
                borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.62)", color: hue.deep, fontSize: 15, fontWeight: 650,
              }}>Ask what it would find</Link>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
