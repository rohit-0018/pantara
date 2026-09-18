import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { Label, H, Panel, Btn, Chip } from "@/components/prim";
import { Onboard } from "@/components/Onboard";
import { SpringNum } from "@/components/draw";
import { DOMAINS } from "@/lib/taxonomy";
import { BRICKS, SOCIETIES } from "@/lib/seed";
import { SURFACE_HUE } from "@/lib/palette";

export const metadata = pageMeta("onboarding");

export const dynamic = "force-dynamic";

export default function Onboarding() {
  const hue = SURFACE_HUE.onboarding;
  const openCounts = Object.fromEntries(DOMAINS.map((d) => [d.id, BRICKS.filter((b) => b.domain === d.id && b.state === "open").length]));
  /* ⛔ ROUND NINE · THIS TAB TOLD A NEW MEMBER THEY CLEAR A ROOM THEY DO NOT.
     `clearsFor` read two of the five legs of `Society["bar"]` and ignored
     `capital`, `domains` and `entityKind`. The one room it returned was
     First Cheque, whose real bar is
     `{ minDelivered: 0, capital: ["1m-10m","over-10m"], domains: ["CP"],
        minStanding: 0 }` — so a member who had just answered "None declared" to
     the capital question and picked Protocol Engineering was shown a lime panel
     headed "Rooms whose door you already clear → First Cheque", captioned
     "Drawn from admission rules you already satisfy". They did not satisfy them.

     And it could not have been right here: three of the five clauses are the
     member's ANSWERS, which do not exist until they are typed. The whole bar
     travels to the client and the clears are computed from the live answers. */
  const societies = SOCIETIES.map((s) => ({
    id: s.id, name: s.name, blurb: s.blurb,
    minDelivered: s.bar?.minDelivered ?? 0, minStanding: s.bar?.minStanding ?? 0,
    route: s.route,
    bar: s.bar ? { capital: s.bar.capital, domains: s.bar.domains, entityKind: s.bar.entityKind } : null,
  }));
  /* what is true with NO answers: how many rooms open on a stated bar at all */
  const barRooms = SOCIETIES.filter((s) => s.route === "bar").length;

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
            /* ⛔ "1 rooms", rendered at both widths. And the figure it was
               pluralising was wrong anyway. This one is true before a single
               answer exists, which is what a doorway figure has to be. */
            { figure: String(barRooms), label: barRooms === 1 ? "room opens on a stated bar" : "rooms open on a stated bar" },
          ]}
        />

        <Onboard domains={DOMAINS.map((d) => ({ id: d.id, name: d.name, gloss: d.gloss, open: d.open }))}
          societies={societies} openCounts={openCounts} />
      </div>
    </Shell>
  );
}
