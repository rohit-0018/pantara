// accounts.saveSocialCard / postSocialCard — the social side of a person (src/modules/accounts/cards.ts; client call 2026-10-19, items 12–17)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { SOCIAL_ITEMS, AUDIENCES, MAX_LIST, isEmptyCard, isEmptyLife, type SocialCard } from "../cards";
import { lifeFrom } from "../life-queries";

const item = (max: number) => z.string().trim().max(max, `Keep each one under ${max} characters.`);
const list = (max: number) => z.array(item(max)).max(MAX_LIST, `Up to ${MAX_LIST} in each list.`);
const by = Object.fromEntries(SOCIAL_ITEMS.map((i) => [i.key, i.max])) as Record<string, number>;

export const SocialCardInput = z.object({
  line: item(by.line!).optional(), place: item(by.place!).optional(),
  hobbies: list(by.hobbies!).default([]), causes: list(by.causes!).default([]), charities: list(by.charities!).default([]), goals: list(by.goals!).default([]),
  shown: z.record(z.enum(SOCIAL_ITEMS.map((i) => i.key) as [string, ...string[]]), z.enum(AUDIENCES)).default({}),
});

export const saveSocialCard = defineAct({
  name: "accounts.saveSocialCard",
  input: SocialCardInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const card = { line: input.line || null, place: input.place || null, hobbies: input.hobbies, causes: input.causes, charities: input.charities, goals: input.goals };
    const row = { ...card, shown: JSON.stringify(input.shown), updated_at: new Date() };
    const was = await tx.selectFrom("social_cards").select("posted_at").where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (was) await tx.updateTable("social_cards").set(row).where("person_id", "=", actor.personId).execute();
    else await tx.insertInto("social_cards").values({ person_id: actor.personId, ...row }).execute();
    // an emptied card is never left posted: there is nothing to show, and a later save should not go out unasked
    const emptied = !!was?.posted_at && isEmptyCard(card);
    if (emptied) await tx.updateTable("social_cards").set({ posted_at: null }).where("person_id", "=", actor.personId).execute();
    await emit({ name: "social_card.saved", subjectType: "person", subjectId: actor.personId });
    return did(emptied ? "Saved. The card is empty, so it is no longer posted." : was?.posted_at ? "Saved. Your posted card shows it now." : "Saved. Only you see it until you post it.", { href: "/settings#cards" });
  },
});

export const postSocialCard = defineAct({
  name: "accounts.postSocialCard",
  input: z.object({ post: z.boolean() }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("social_cards").selectAll().where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (input.post) {
      if (!c || (isEmptyCard(c as SocialCard) && isEmptyLife(lifeFrom(c as never)))) throw new Refused("Add at least one thing to your social card first, then post it.", "empty");
      if (c.posted_at) return did("Your social card is already posted.", { href: "/settings#cards" });
      await tx.updateTable("social_cards").set({ posted_at: new Date() }).where("person_id", "=", actor.personId).execute();
      await emit({ name: "social_card.posted", subjectType: "person", subjectId: actor.personId });
      return did("Posted. People can flip your card to see it, as far as each item allows.", { href: "/settings#cards" });
    }
    if (!c?.posted_at) return did("Your social card is not posted.", { href: "/settings#cards" });
    await tx.updateTable("social_cards").set({ posted_at: null }).where("person_id", "=", actor.personId).execute();
    await emit({ name: "social_card.taken_down", subjectType: "person", subjectId: actor.personId });
    return did("Taken down. Only you see your social card now.", { href: "/settings#cards" });
  },
});
