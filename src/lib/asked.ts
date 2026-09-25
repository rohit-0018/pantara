/* ─── ROUND 22 · E3 · WHAT THE PRODUCT READS, AND WHEN IT ASKED ─────────────

   ⛔ **THE DEFECT, DRIVEN: six of the nine `Consent` fields are never asked and
   ALL NINE ARE READ** — so six of the rules governing who may contact you,
   introduce you, name you on a venture or list you as a reference were decided
   for you by a generator. **The whole `PersonalCard` — nine fields — is never
   asked and has no editor anywhere.** *Read counts, driven: `contactable` 8 ·
   `mayIntroduce` 9 · `bars` 11 · `hobbies` 5.*

   ⛔ **AND THE ANSWER IS NOT A LONGER FUNNEL. A stranger will not answer
   seventeen questions at a door.** *The ruling below is the row's deliverable:
   which answers are required to become a member, which are asked in the product
   at the moment they first matter, and which are defaulted — **with the default
   stated on the profile, so it is visible rather than silent.***

   ⚑ **SILENCE IS REFUSAL IN THIS RECORD, AND A DEFAULT NOBODY WAS SHOWN IS
   SILENCE PRETENDING TO BE AN ANSWER.** Every `DEFAULT` below is the refusing
   answer, and every one of them is drawn on the member's own record.

   **ONE FILE, TWO READERS:** `components/Arrived.tsx` draws it and
   `npm run asked` checks that nothing the product reads is missing from it —
   the same shape as `lib/handles.ts` and `lib/mentions.ts`.               */

/* ⛔ THE FOURTH CLASS EXISTS BECAUSE THE GATE FOUND IT: `platform`.
   *The row's rule — "no field the product READS is a field the member was never
   given a chance to SET" — binds every field that is a MEMBER'S TO SET.* **A
   tier, a verification, a restriction and a removal are not answers: they are
   things the platform does TO a member, and offering them as a question would
   be the lie.** ⚑ They are ruled here anyway, with what decides them, because a
   field read 27 times and explained nowhere is the same defect one class over. */
export type When = "door" | "in-product" | "default" | "platform";

export interface Asked {
  /** `Consent.mayIntroduce`, `PersonalCard.hobbies` — the path the gate checks */
  path: string;
  /** what a member would call it */
  says: string;
  when: When;
  /** for `door`: the step. for `in-product`: THE MOMENT IT FIRST MATTERS.
   *  for `default`: what the answer is until they change it. */
  where: string;
}

export const ASKED: Asked[] = [
  /* ── the door, and it is eight questions on six steps ─────────────────── */
  { path: "Member.handle",   says: "Your handle",            when: "door", where: "Step 1" },
  { path: "Member.kind",     says: "Person or company",      when: "door", where: "Step 2" },
  { path: "Member.domains",  says: "The fields you work in", when: "door", where: "Step 3" },
  { path: "Member.capital",  says: "The capital behind you", when: "door", where: "Step 4" },
  { path: "Consent.recordVisibility", says: "Who sees your record", when: "door", where: "Step 5" },
  { path: "Consent.cardVisibility",   says: "Who sees your card",   when: "door", where: "Step 5" },
  { path: "Consent.contactable",      says: "Who may contact you",  when: "door", where: "Step 5" },

  /* ── asked in the product, at the moment it first matters ─────────────── */
  /* ⛔ THE MOMENT IS THE RULING. "Later in settings" is not a moment — it is a
     place a member has to think of going, which is how a permission ends up
     decided by whoever wrote the default. */
  { path: "Consent.mayIntroduce", says: "Whether somebody may introduce you", when: "in-product",
    where: "the first time a member asks to introduce you — the request names you and you answer it" },
  { path: "Consent.introductionPrice", says: "What an introduction to you costs", when: "in-product",
    where: "asked with the permission above, because a price without a permission is a number about nothing" },
  { path: "Consent.mayTagIntoWork", says: "Whether you may be named beside a job", when: "in-product",
    where: "the first time somebody names you beside a job — round 21's composer refuses it by name and says what would clear it" },
  { path: "Consent.mayNameOnVenture", says: "Whether a venture may name you", when: "in-product",
    where: "the first time a venture wall would carry your name" },
  { path: "Consent.mayListAsReference", says: "Whether you may be cited as a reference", when: "in-product",
    where: "the first time a member cites you on their own record" },
  { path: "PersonalCard.hobbies",   says: "What you do outside work", when: "in-product", where: "Pantara Life, when you choose to write a card" },
  { path: "PersonalCard.interests", says: "What you follow",          when: "in-product", where: "Pantara Life, when you choose to write a card" },
  { path: "PersonalCard.causes",    says: "What you give time to",    when: "in-product", where: "Pantara Life, when you choose to write a card" },
  { path: "PersonalCard.industry",  says: "The industry you sit in",  when: "in-product", where: "Pantara Life, when you choose to write a card" },
  { path: "PersonalCard.bars",      says: "Who you will match with",  when: "in-product", where: "Pantara Life, on the card itself" },
  { path: "PersonalCard.fieldVisibility", says: "Who sees each line of your card", when: "in-product", where: "Pantara Life, per line, as you write it" },
  { path: "PersonalCard.reasonLines", says: "Why you said each of those", when: "in-product", where: "Pantara Life, beside the line it explains" },

  /* ── defaulted, and the default is the refusing answer ────────────────── */
  { path: "Consent.shownInNetwork", says: "Whether you appear in the network graph", when: "default",
    where: "No, until you say otherwise" },
  { path: "PersonalCard.nationality", says: "Your nationality", when: "default",
    where: "Not asked and not held — the record has no use for it that a member has agreed to" },
  { path: "PersonalCard.age", says: "Your age", when: "default",
    where: "Not asked and not held — the record has no use for it that a member has agreed to" },

  /* ── a member's own words, and the surface that takes them is `E4` ─────── */
  { path: "Member.name",  says: "The name you go by",  when: "in-product", where: "your own profile — until you set one it is your handle" },
  { path: "Member.bio",   says: "One line about you",  when: "in-product", where: "your own profile — empty until you write it" },
  { path: "Member.location",     says: "Where you are",      when: "in-product", where: "your own profile" },
  { path: "Member.jurisdiction", says: "The law you sit under", when: "in-product", where: "your own profile — it decides which contracts you can be party to" },
  { path: "Member.prior", says: "Work you did before Pantara", when: "in-product",
    where: "your own profile — declared, never confirmed, and drawn unlike a row somebody ticked" },

  /* ── the platform's own, and a member is told rather than asked ────────── */
  { path: "Member.hue",  says: "Your identity square's colour", when: "platform", where: "derived from your handle, so it is yours and nobody chose it" },
  { path: "Member.face", says: "Your identity square's face",   when: "platform", where: "derived from your handle" },
  { path: "Member.joinedAt", says: "When you joined", when: "platform", where: "the instant the row was written" },
  /* ⛔ ROUND 28 · L4 · THE DOOR ASKS FOR IT AND THE PLATFORM DECIDES IT. *A
     member types a code out of their own inbox on the door's last step, and
     what gets stored is `credentials.verified_at` — nobody is asked "may we
     record that you proved this".* **`platform`, and the record says so on the
     member's own page: the trust score's first ground reads "The address on the
     account is proven" with the date, or the honest reason it is not.** */
  { path: "Member.addressProven", says: "When you proved the address on your account", when: "platform",
    where: "the door's last step, when you enter the code sent to it" },
  { path: "Member.identityVerified", says: "Whether your identity is checked", when: "platform",
    where: "the first time money moves — the door says so on its last step" },
  { path: "Member.entityVerified", says: "Whether your company is checked", when: "platform",
    where: "the first time a company is paid" },
  /* ⛔ ROUND 39 · N2 · IT SAID "you cannot write one" AND HIS RULING OVERTURNS IT.
     > **2026-09-25:** *"a declared number gets recorded but opens nothing until
     > confirmed"* — ***"somebody else must confirm it."***
     ⛑ **THE PRODUCT NOW TELLS A MEMBER THE SAME THING IT DOES.** *`BRIEF-39`'s
     trap: this sheet and the profile act are two homes for one rule and they
     agreed; changing one would have left the product telling a member something
     it no longer does.* **Both moved in the same commit.** */
  { path: "Member.registrations", says: "Registrations you have declared, and whether anybody confirmed them", when: "in-product",
    where: "your own record — kept and shown, and opening nothing until somebody other than you has checked it" },
  { path: "Member.tier", says: "Your tier", when: "platform", where: "what you pay for, in the Premium room" },
  { path: "Member.restricted", says: "Whether you are restricted", when: "platform",
    where: "Trust & Safety, with the reason and the date on the record" },
  { path: "Member.removed", says: "Whether you have been removed", when: "platform",
    where: "Trust & Safety — and the rows you were party to are never deleted" },
];

/** what a member is shown on their own record: everything that was not asked. */
export const NOT_ASKED_AT_THE_DOOR = ASKED.filter((a) => a.when !== "door");
