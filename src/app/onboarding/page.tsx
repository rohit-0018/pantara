import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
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
    <Shell title="Onboarding" hue={hue} wide>
      <div style={{ display: "grid", gap: 28, paddingTop: 6 }}>
        <Doorway
          eyebrow="Joining"
          icon="onboarding"
          hue={hue}
          job="Six answers, and none of them are decoration"
          fact="Each answer is a field something later reads: what you are shown, which doors you clear, how you settle."
          state={[
            { figure: "6", label: "questions" },
            { figure: String(DOMAINS.filter((d) => d.open).length), label: "fields open at launch" },
            { figure: String(clearsFor.length), label: "rooms you clear with no record" },
          ]}
        />

        <Onboard domains={DOMAINS.map((d) => ({ id: d.id, name: d.name, gloss: d.gloss, open: d.open }))}
          societies={societies} openCounts={openCounts} clearsFor={clearsFor} />
      </div>
    </Shell>
  );
}
