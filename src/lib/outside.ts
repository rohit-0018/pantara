import { MEMBERS, MEMBER_BY_HANDLE, BRICKS, ME } from "./seed";
import { standingOf } from "./standing";
import { neighbours, other } from "./network";
import { NOW, DAY, DOMAIN_BY_ID } from "./taxonomy";
import { mulberry, hash, int, pick, chance } from "./rng";
import { PRICE } from "./credits";
import type { DomainId } from "./types";

/* ⛔ §Z · THE INBOX REACHES OUTSIDE.

   Z2 says the outside messages arrive "as a third choice beside People and
   Societies", and then: "think about navigation and how this can be done
   properly" — which is an instruction to design it, not a specification.

   ⛔ THE ANSWER TAKEN, AND MARKED `raised`: an inbox is organised by PERSON, and
   the service a message came in on is an ATTRIBUTE OF THE MESSAGE, not a folder
   to put it in. So:

     · if somebody who emails you is on Pantara, their email lands IN THEIR
       EXISTING THREAD, marked Gmail. You do not have two conversations with one
       person because they used two apps.
     · the third tab, OUTSIDE, holds only the people who are NOT on Pantara —
       which is precisely the list Z3 asks for ("tell me who from my contacts is
       already on Pantara") read from the other end.
     · the four services are a FILTER inside that tab, never a set of folders.

   The alternative — a folder per service — is what every product does and it is
   why nobody reads three of the four. */

export type ServiceId = "gmail" | "telegram" | "whatsapp" | "x";

export interface Service {
  id: ServiceId; name: string; account: string;
  connected: boolean; hue: string;
  /** what Pantara is allowed to do with it, stated at the point of connection */
  scope: string[];
  count: number;
}

export const SERVICES: Service[] = [
  {
    id: "gmail", name: "Gmail", account: "kirill@ostium.co", connected: true, hue: "var(--color-d-sc)",
    scope: ["Read messages you have not archived", "Draft replies, never send one", "Read the address book to match names"],
    count: 0,
  },
  {
    id: "telegram", name: "Telegram", account: "@kirill", connected: true, hue: "var(--color-d-it)",
    scope: ["Read direct messages", "Draft replies, never send one"],
    count: 0,
  },
  {
    id: "whatsapp", name: "WhatsApp", account: "+44 7700 900412", connected: false, hue: "var(--color-d-gr)",
    scope: ["Read direct messages", "Draft replies, never send one"],
    count: 0,
  },
  {
    id: "x", name: "X", account: "@kirillpov", connected: true, hue: "var(--color-ink)",
    scope: ["Read mentions and direct messages", "Never post"],
    count: 0,
  },
];

export interface OutsideMsg {
  id: string;
  service: ServiceId;
  from: string;            /* the display name as it arrives */
  address: string;
  /** the Pantara handle, if this person is on the platform */
  handle?: string;
  subject: string;
  body: string;
  at: number;
  unread: boolean;
  /* §Z4 · what the Analyst worked out about this person or this message */
  found?: Found;
}

export interface Found {
  line: string;            /* what it established */
  source: string;          /* where it read it — a registry, a record, the web */
  suggestion: string;      /* what to do about it */
  act: "draft" | "intro" | "job" | "watch";
  cost: number;
}

const OUTSIDERS: { name: string; address: string; service: ServiceId; subject: string; body: string; found?: Found }[] = [
  {
    name: "Priya Raghunathan", address: "priya@saffronsports.in", service: "gmail",
    subject: "Distribution in Maharashtra and Karnataka",
    body: "We move about 40,000 units a month across two states and we are looking at hydration brands to add. Could we talk next week?",
    found: {
      line: "Saffron Sports Distribution, registered in Mumbai since 2019, 41 employees on the last filing.",
      source: "Read from the Indian company register, not from the message.",
      suggestion: "You have four jobs drafted for the Indian market and no distributor edge there. Reply, and put the introduction on the record.",
      act: "draft", cost: PRICE.inboxSuggestion,
    },
  },
  {
    name: "Tomás Ferreira", address: "@tomasferreira", service: "telegram",
    subject: "Saw the Brazil listing",
    body: "I ran the São Paulo launch for two beverage brands. Happy to walk you through what actually worked.",
    found: {
      line: "Not on Pantara. Two people you have worked with have worked with him.",
      source: "Read from your own network, not from the message.",
      suggestion: "Ask one of them first. An introduction from inside your record costs nothing and carries more than a cold reply.",
      act: "intro", cost: PRICE.inboxSuggestion,
    },
  },
  {
    name: "Nadia Osei", address: "@nadia_builds", service: "x",
    subject: "mentioned you",
    body: "the pricing transparency on @pantara is the first honest thing I have seen in this category all year",
    found: {
      line: "1,100 followers, writes about operations rather than about tools.",
      source: "Read from the post itself. No follower ranking is stored.",
      suggestion: "Nothing to do. Added to tomorrow's brief so it is not lost.",
      act: "watch", cost: 0,
    },
  },
  {
    name: "Helmut Braun", address: "h.braun@nordlicht-labs.de", service: "gmail",
    subject: "Invoice 4471 — overdue",
    body: "Our records show 4471 outstanding at 30 days. Please confirm the payment date.",
    found: {
      line: "This names no job on Pantara, so nothing on your record is affected by it.",
      source: "Checked against every brick you hold or issued.",
      suggestion: "Answer it yourself. The Clerk can draft a holding reply if the date is disputed.",
      act: "draft", cost: PRICE.inboxSuggestion,
    },
  },
  {
    name: "Amaka Nwosu", address: "amaka@fieldnotes.africa", service: "gmail",
    subject: "Athlete partnerships — South Africa",
    body: "You are not visible in this market at all. I represent four track athletes who would fit a hydration brand.",
    found: {
      line: "South Africa reads at 37% visibility on your own figures, below the 38% median.",
      source: "Read from your SEO figures, not from the message.",
      suggestion: "There is already a drafted job for this. Post it and reply with the code.",
      act: "job", cost: PRICE.delegatedAction,
    },
  },
];

/* ─── ROUND 26 · K3 · WHOSE MAILBOX THIS IS ────────────────────────────────

   > # ⛔ **THIS WHOLE MODULE IS ONE MEMBER'S INBOX, AND IT WAS SERVED TO EVERYBODY AS THEIRS.**
   > *Four strangers' emails with their bodies written out, four Pantara members
   > "who happened to use another app", a daily brief reading them, and a
   > contacts list built from the protagonist's confirmed lines.* **Driven: a
   > member who joined minutes ago opened their Inbox and found "Outside 4".**

   ⛔ **A MAILBOX IS A CONNECTED ACCOUNT, AND NOTHING CONNECTS ONE YET.** *There
   is no `connections` table and this row does not add one — so the honest
   answer is the one the record can actually give: the generated mailbox belongs
   to the member the record was generated around, and nobody else has connected
   anything.* **`BRIEF-26`: a fresh member seeing nothing is the correct answer.**
   ⚑ **AND IT IS ONE PREDICATE, HERE, NOT A BRANCH ON THE SURFACE** — the day a
   `connections` table exists, `connected()` reads it and no caller changes. */
export function connected(handle: string): boolean {
  return handle === ME;
}

export function outsideMessages(handle: string): OutsideMsg[] {
  if (!connected(handle)) return [];
  const r = mulberry(hash("outside"));
  const out: OutsideMsg[] = [];

  /* the strangers, each with something the Analyst established about them */
  OUTSIDERS.forEach((o, i) => {
    out.push({
      id: `o${i}`, service: o.service, from: o.name, address: o.address,
      subject: o.subject, body: o.body,
      at: NOW - int(r, 20, 3400) * 60_000,
      unread: i < 3,
      found: o.found,
    });
  });

  /* and the people who ARE on Pantara and happened to use another app. These
     never appear in the Outside tab — they are listed here so the surface can
     say how many were folded into their own threads instead. */
  const known = MEMBERS.filter((m) => !m.removed && m.handle !== ME).slice(0, 4);
  known.forEach((m, i) => {
    out.push({
      id: `k${i}`, service: pick(r, ["gmail", "telegram", "x"] as ServiceId[]),
      from: m.name, address: `${m.handle}@${m.handle}.co`, handle: m.handle,
      subject: "About the open job",
      body: "Sent this to your email rather than through Pantara — same thing.",
      at: NOW - int(r, 30, 5000) * 60_000, unread: chance(r, 0.4),
    });
  });

  return out.sort((a, z) => z.at - a.at);
}

export function services(handle: string): Service[] {
  if (!connected(handle)) return [];
  const msgs = outsideMessages(handle);
  return SERVICES.map((s) => ({ ...s, count: msgs.filter((m) => m.service === s.id && !m.handle).length }));
}

/* §Z3 · the daily brief. It is a READING of what happened, not a list of it. */
export interface Brief {
  at: number;
  lines: { text: string; service?: ServiceId; kind: "read" | "match" | "act" }[];
  cost: number;
  on: boolean;
}

export function dailyBrief(handle: string): Brief | null {
  if (!connected(handle)) return null;
  const msgs = outsideMessages(handle);
  const outsiders = msgs.filter((m) => !m.handle);
  const known = msgs.filter((m) => m.handle);
  const acts = outsiders.filter((m) => m.found && m.found.act !== "watch").length;

  return {
    at: NOW - 3 * 3600_000,
    on: true,
    cost: PRICE.inboxDailyBrief,
    lines: [
      { kind: "read", service: "gmail", text: `${msgs.filter((m) => m.service === "gmail").length} emails. Two are about markets you are invisible in; one is an invoice that names no job on Pantara.` },
      { kind: "match", text: `${known.length} of the people who wrote to you this week are already on Pantara. Their messages are in their own threads rather than here.` },
      { kind: "read", service: "x", text: "One mention, and it is about the pricing being readable. Nothing to answer." },
      { kind: "act", text: `${acts} of these are worth an action today. Each one says what it would cost before you take it.` },
    ],
  };
}

/* §Z3 · who from the outside is already here — read from the other end */
export function contactsOnPantara(handle: string): { handle: string; name: string; why: string; delivered: number }[] {
  return outsideMessages(handle)
    .filter((m) => m.handle)
    .map((m) => {
      const s = standingOf(m.handle!);
      const shared = neighbours(ME).map((e) => other(e, ME)).includes(m.handle!);
      return {
        handle: m.handle!,
        name: m.from,
        why: shared ? "You have a confirmed line with them already" : "On Pantara, no confirmed work between you yet",
        delivered: s.delivered,
      };
    });
}
