/* ─── ROUND 22 · E1 · WHAT A HANDLE MAY BE ──────────────────────────────────

   ⛔ **THE HANDLE IS THE FIRST IRREVERSIBLE THING A STRANGER CHOOSES.** It is a
   unique label on an id and it is what **86 files** still look a member up by.
   *`D1`: "the label carries a uniqueness constraint, because it is what every
   existing file still looks things up by."*

   ⚑ **ONE RULE, TWO READERS — the check as you type and the guard on the
   write.** *The same shape as `lib/mentions.ts`: the surface may not say yes to
   something the writer will refuse, and the writer may not accept something the
   surface called impossible.*

   ⛔ **AND A REFUSAL SAYS WHAT WOULD MAKE IT PASS (§G11).** *"Taken" is a
   verdict; "taken — try another" is a verdict with a door in it. The reference
   this row is built from (refero screen `4c8c0436`, Dribbble) says only
   "Username has already been taken", and that is the half we do not copy.*   */

/** ⚑ THE SHAPE THE PRODUCT ALREADY WRITES: `@ines`, `@weizhang`, `@benadeyemi`.
 *  `lib/mentions.ts`'s `HANDLE_RE` is the same grammar read from the other end
 *  — what it can FIND in a sentence is what this may MINT. */
export const HANDLE_SHAPE = /^[a-z][a-z0-9-]{1,23}$/;

/** ⛔ NAMES THE PRODUCT ALREADY SPEAKS WITH. `everyone` is the audience
 *  sentinel `D3` established, `pantara` and `analyst` are the house and the
 *  thing a member tags in a reply — `PostCard.tsx:317` resolves both. A member
 *  holding one of these would make a sentence mean two things. */
export const RESERVED = new Set(["pantara", "analyst", "everyone", "house", "admin", "support", "pantara-analyst"]);

export type Verdict = { ok: true } | { ok: false; why: string };

/** the shape and the reserved list — everything that can be decided without
 *  asking the record. The caller adds "taken". */
export function readHandle(raw: string): Verdict {
  const h = raw.trim().toLowerCase();
  if (!h) return { ok: false, why: "Pick a handle — it is how every other member will name you." };
  if (h.length < 2) return { ok: false, why: "Two characters at least. One is not a name anybody can say." };
  if (h.length > 24) return { ok: false, why: "Twenty-four characters at most — it has to fit beside your posts." };
  if (!/^[a-z]/.test(h)) return { ok: false, why: "Start with a letter, so it reads as a name and not as a code." };
  if (!HANDLE_SHAPE.test(h)) return { ok: false, why: "Letters, numbers and hyphens only — anything else breaks the @ in a sentence." };
  if (RESERVED.has(h)) return { ok: false, why: "That one is the platform's own — pick another and it will be yours alone." };
  return { ok: true };
}
