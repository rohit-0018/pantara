import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Label, H, Panel, Btn, Chip } from "@/components/prim";
import { Onboard } from "@/components/Onboard";
import { SpringNum } from "@/components/draw";
import { DOMAINS } from "@/lib/taxonomy";
import { BRICKS, SOCIETIES } from "@/lib/seed";
import { SURFACE_HUE } from "@/lib/palette";

export const dynamic = "force-dynamic";

export default function Onboarding() {
  const hue = SURFACE_HUE.onboarding;
  const openCounts = Object.fromEntries(DOMAINS.map((d) => [d.id, BRICKS.filter((b) => b.domain === d.id && b.state === "open").length]));
  const societies = SOCIETIES.map((s) => ({
    id: s.id, name: s.name, blurb: s.blurb,
    minDelivered: s.bar?.minDelivered ?? 0, minStanding: s.bar?.minStanding ?? 0,
  }));
  /* Rooms a member with no record already clears: only those whose bar is zero. */
  const clearsFor = SOCIETIES.filter((s) => s.route === "bar" && (s.bar?.minDelivered ?? 0) === 0 && (s.bar?.minStanding ?? 0) === 0).map((s) => s.id);

  return (
    <Shell title="Onboarding" sub="None of it is for display" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>
        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 16, maxWidth: 700 }}>
            <h1 className="display" style={{ fontSize: "clamp(30px, 4.8vw, 58px)" }}>Six answers, and none of them are decoration</h1>
            <p style={{ fontSize: 16, color: "var(--room-ink-2)", lineHeight: 1.5 }}>
              Every one is a field something later reads: what the Market shows you, which doors you clear, how you
              settle, and who can reach you. That is why you are asked rather than profiled — and why nothing here
              has a default.
            </p>
          </div>
        </Room>

        <Onboard domains={DOMAINS.map((d) => ({ id: d.id, name: d.name, gloss: d.gloss, open: d.open }))}
          societies={societies} openCounts={openCounts} clearsFor={clearsFor} />
      </div>
    </Shell>
  );
}
