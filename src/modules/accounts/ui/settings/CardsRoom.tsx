// Settings · Your cards (client call 2026-10-19, items 12–17): the social card written beside the card people meet, as each kind of viewer
// meets it, with its switch (posted or only you). Every item says who sees it, beside it. The work side is written in Profile above.
import { fmtDate } from "@/core/when";
import type { SocialCard } from "../../cards";
import { CardsEditor } from "./CardsEditor";
import { SettingsRoom } from "./SettingsRoom";

type Card = SocialCard & { shown: unknown; posted_at: Date | null };

export function CardsRoom({ me, role, card, tz, workShown }: { me: { name: string | null; headline: string | null; bio: string | null }; role: string | null; card: Card | null; tz: string; /** the record reads the work side only where the company attaches personal profiles */ workShown: boolean }) {
  const saved: SocialCard = card ? { line: card.line, hobbies: card.hobbies, causes: card.causes, charities: card.charities, goals: card.goals, place: card.place } : { line: null, hobbies: [], causes: [], charities: [], goals: [], place: null };
  return (
    <SettingsRoom id="cards" title="Your cards" sub="People meet your work card first and can flip it to your social side once you post it. Write the social side here and watch the card change as you go.">
      <CardsEditor me={me} workShown={workShown} role={role} saved={saved} shown={card?.shown} postedOn={card?.posted_at ? fmtDate(card.posted_at, tz) : null} />
    </SettingsRoom>
  );
}
