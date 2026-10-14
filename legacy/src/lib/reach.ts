import { BRICKS, MEMBER_BY_HANDLE, MEMBERSHIPS } from "./seed";

/* ─── ROUND 15 · §M7 · CONSENT OVER REACH ────────────────────────────────────

   `SPEC` The Inbox §8. The manifest's own admission: *"Printed as absent on the
   surface: the member's contact rules exist on their record and card, and the
   messaging layer does not read them yet."*

   ⛔ THIS IS THE FOURTH RULE IN ONE ROUND THAT THE RECORD ALREADY CARRIED AND
   NOTHING READ, and at four it stops being a coincidence and becomes the
   round's actual finding. `requiresCredential` had sat unread on three domains
   since round one. A newcomer cap was admitted as structural and was not.
   `Consent.contactable` is set on every member, counted on your own Inbox —
   *"how many people may reach you"* — and never once consulted when somebody
   tries to reach somebody else. A rule that is only ever read in the direction
   that flatters you is not a rule.

   ⛔ AND IT IS ONE FUNCTION, WHICH IS THE POINT. The credential check, the
   newcomer cap and this all went the same way: the rule lived in a type and the
   enforcement lived nowhere, so every surface invented its own half-answer —
   `life.ts` computed `direct: contactable === "anyone"` and used it to change a
   SENTENCE rather than to refuse anything. One reader, every surface. */

export type Reachable = {
  ok: boolean;
  /** what stands in the way, in their terms rather than the system's */
  why: string;
  /** what would clear it, where anything would */
  route: "direct" | "introduction" | "room" | "closed";
};

export function mayReach(from: string, to: string): Reachable {
  if (from === to) return { ok: true, why: "yourself", route: "direct" };
  const m = MEMBER_BY_HANDLE[to];
  if (!m) return { ok: false, why: "No such member.", route: "closed" };

  switch (m.consent.contactable) {
    case "anyone":
      return { ok: true, why: "They take messages from anybody.", route: "direct" };

    case "mutuals": {
      /* ⛔ A MUTUAL IS A CONFIRMED JOB, NEVER A FOLLOW. This product's whole
         argument is that the graph is built from work both parties ticked, and
         a contact rule that read a follower list would be the first place it
         was not. */
      const shared = BRICKS.some((b) =>
        (b.state === "verified" || b.state === "settled")
        && ((b.holder === from && b.issuer === to) || (b.holder === to && b.issuer === from)));
      return shared
        ? { ok: true, why: "You have finished work together.", route: "direct" }
        : { ok: false, why: "They take messages from people they have worked with. You have not finished a job together.", route: "introduction" };
    }

    case "society": {
      const mine = new Set(MEMBERSHIPS.filter((x) => x.handle === from).map((x) => x.society));
      const shared = MEMBERSHIPS.filter((x) => x.handle === to).map((x) => x.society).find((s) => mine.has(s));
      return shared
        ? { ok: true, why: "You are both in the same room.", route: "room" }
        : { ok: false, why: "They take messages inside their rooms. You are not in one of them.", route: "room" };
    }

    case "nobody":
      /* ⛔ AND "nobody" MEANS NOBODY, INCLUDING THROUGH AN INTRODUCTION. The
         softer reading — that a mutual could still get through — is the one
         every product reaches for, and it makes the setting a suggestion. */
      return { ok: false, why: "They take no messages at all. This is not a bar you can clear; it is a door they closed.", route: "closed" };
  }
}

/** how many members this one may reach — the mirror of the Inbox's own figure,
 *  which has always counted the other direction */
export function reachableBy(from: string): number {
  return Object.keys(MEMBER_BY_HANDLE).filter((h) => h !== "pantara" && h !== from && mayReach(from, h).ok).length;
}
