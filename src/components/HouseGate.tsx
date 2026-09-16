import Link from "next/link";
import { Shell } from "./Shell";
import { Icon } from "./icons";
import { PRICE_OF } from "@/lib/pricing";

/* §W · a House place a member has not bought is not hidden — it is shown
   locked, for the same reason the switcher draws its locked stages: a
   progression you cannot see is a wall. What is withheld here is the DATA, not
   the description of it. */
/* ⛔ ROUND NINE · THE GATE PROMISED A READ IT DID NOT OFFER.
   Its own copy says "nothing about what it does is a secret, and you can read
   all of it before you decide" — and then gives you two links, one to the price
   list and one to the Analyst. `?preview=1` exists on every gated route and
   only `/life` ever offered the button.

   The consequence on Flows was total: `seed.ts:87` makes the `pantara` house
   account the only `tier: "house"` row in the product, so `isHouse()` is false
   for every human account and `/flows` ALWAYS rendered this gate. 275 lines of
   FlowCanvas were dead code in the running product — a surface nobody could
   reach, and the gate in front of it was the reason.

   A locked door you can read is this product's own rule. Now the gate carries
   the read. */
export function HouseGate({
  name, hue, what, tier = "house", preview,
}: { name: string; hue: { solid: string; room: string; deep: string }; what: string;
  tier?: "operator" | "house";
  /** the route's own `?preview=1` href. Without it the gate keeps its promise
      unkept, so every caller passes one. */
  preview?: string }) {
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
              {preview && (
                <Link href={preview} style={{
                  display: "inline-flex", alignItems: "center", height: 48, padding: "0 24px",
                  borderRadius: "var(--r-pill)", background: "transparent", color: hue.deep,
                  fontSize: 15, fontWeight: 650, outline: `1.5px solid ${hue.solid}`, outlineOffset: -1.5,
                }}>Look at it first</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
