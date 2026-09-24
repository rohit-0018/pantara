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

type SP = Record<string, string | string[] | undefined>;

export default async function Onboarding({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 27 · K5 · THE TOKEN IS THE PART AFTER THE QUESTION MARK. *`?i=` —
   one letter, because it travels in a link somebody reads out loud.* ⚑ It is
   carried to the join and never shown as a field: a person who followed a link
   should not be made to copy a code out of it. */
  const sp = await searchParams;
  const invite = ((Array.isArray(sp.i) ? sp.i[0] : sp.i) ?? "").trim();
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
        {/* ⛔ ROUND 14 · S3 · THE SUB LISTED THREE OF THE TWELVE THINGS THE
              PILLS BELOW IT LIST IN FULL. "what you are shown, which doors you
              clear, how you settle" is a sample of a list that is on the same
              screen, complete, with the step each one belongs to. 19 words to
              8, and the sentence is now the only thing on the door the list
              cannot say for itself. */}
        <Doorway
          eyebrow="Joining"
          icon="onboarding"
          hue={hue}
          job="Six answers, and none of them are decoration"
          fact="Each answer is a field something later reads."
          /* ⛔ §J1 · A FLOW'S PRIMARY IS ITS FIRST STEP. On the one surface
             that is a sequence, the way in was a heading. */
          actions={<Btn href="#step" tone="brand">Claim a handle</Btn>}
          state={[
            /* ⛔ "6 questions" against an h1 reading "SIX answers" and a step
               counter reading "Step 1 of SIX". Three statements of one number
               inside 500px. */
            { figure: String(DOMAINS.filter((d) => d.open).length), label: "fields open at launch" },
            /* ⛔ "1 rooms", rendered at both widths. And the figure it was
               pluralising was wrong anyway. This one is true before a single
               answer exists, which is what a doorway figure has to be. */
            { figure: String(barRooms), label: barRooms === 1 ? "room opens on a stated bar" : "rooms open on a stated bar" },
          ]}
        />

        {/* §J1 · the door's action lands on the first question rather than on
            the heading above it. */}
        <div id="step" style={{ scrollMarginTop: 76 }}>
          <Onboard domains={DOMAINS.map((d) => ({ id: d.id, name: d.name, gloss: d.gloss, open: d.open }))}
            societies={societies} openCounts={openCounts} invite={invite} />
        </div>
      </div>
    </Shell>
  );
}
