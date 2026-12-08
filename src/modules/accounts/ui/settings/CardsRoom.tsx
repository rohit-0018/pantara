// Settings · Your cards (client call 2026-10-19, items 12–17; 2026-11-26, 41:14): the work profile and the Pantara Life card side by side,
// as each kind of viewer meets them, with Pantara Life's form under them. The work side's words are written in Profile below.
import { fmtDate } from "@/core/when";
import type { SocialCard } from "../../cards";
import { CardsEditor } from "./CardsEditor";
import { SettingsRoom } from "./SettingsRoom";

/** Pantara Life is coming soon (Kirill 2026-12-03: "social card is Pantara Life, put it as coming soon"): its card says so and its form
 *  waits. Set to false when it opens; what members wrote before stays saved. */
const LIFE_SOON = true;

type Card = SocialCard & { shown: unknown; posted_at: Date | null };

export function CardsRoom({ me, role, card, tz, workShown, company, badges, house, initials, picture, profile }: { me: { name: string | null; headline: string | null; bio: string | null }; role: string | null; card: Card | null; tz: string;
  /** the record reads the work side only where the company attaches personal profiles */ workShown: boolean;
  company?: string | null; badges?: React.ReactNode; /** the company is on House: Pantara Life is open */ house?: boolean;
  /** the avatar's letters (accounts/setup initialsOf: the name's, else the email's first) */ initials?: string;
  /** the picture they chose */ picture?: string | null; /** their profile page, when others can open it */ profile?: string | null }) {
  const saved: SocialCard = card ? { line: card.line, hobbies: card.hobbies, causes: card.causes, charities: card.charities, goals: card.goals, place: card.place } : { line: null, hobbies: [], causes: [], charities: [], goals: [], place: null };
  return (
    <SettingsRoom id="cards" title="Your cards">
      <CardsEditor me={me} workShown={workShown} role={role} saved={saved} shown={card?.shown} postedOn={card?.posted_at ? fmtDate(card.posted_at, tz) : null} company={company} badges={badges} house={house} initials={initials} soon={LIFE_SOON}
        picture={picture ?? null} profile={profile ?? null} />
    </SettingsRoom>
  );
}
