// records.setWorkCard / addOffer / removeOffer — the work card's own settings (Checklist 78-79, design/58): who sees each line, and what the
// person sells and at what price. Everything else on the card is the record's (fields, licences, past work, the score), written where it is.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CURRENCIES, toMinor, fmt } from "@/core/money";
import { AUDIENCES } from "@/modules/accounts/cards";
import { WORK_LINE_KEYS, UNITS } from "../work-card";

const MAX_OFFERS = 12;

export const setWorkCard = defineAct({
  name: "records.setWorkCard",
  input: z.object({ shown: z.record(z.enum(WORK_LINE_KEYS as [string, ...string[]]), z.enum(AUDIENCES)) }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const was = await tx.selectFrom("work_cards").select("shown").where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    const shown = { ...((was?.shown && typeof was.shown === "object" ? was.shown : {}) as Record<string, unknown>), ...input.shown };
    await tx.insertInto("work_cards").values({ person_id: actor.personId, shown: JSON.stringify(shown), updated_at: new Date() })
      .onConflict((oc) => oc.column("person_id").doUpdateSet({ shown: JSON.stringify(shown), updated_at: new Date() })).execute();
    await emit({ name: "work_card.saved", subjectType: "person", subjectId: actor.personId, data: { shown } });
    return did("Saved. Each line of your work card shows to whom you chose, within what your company's record shows.", { href: "/settings/work-card" });
  },
});

export const addOffer = defineAct({
  name: "records.addOffer",
  input: z.object({ title: z.string().trim().min(2, "Say what you sell.").max(120), price: z.string().trim().min(1, "Give a price."), currency: z.enum(CURRENCIES).default("GBP"), unit: z.enum(Object.keys(UNITS) as [keyof typeof UNITS, ...(keyof typeof UNITS)[]]).default("job") }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const minor = toMinor(input.price);
    if (minor === null) throw new Refused("Write the price as a number, like 250 or 250.50.", "input", { field: "price" });
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst(); // two adds at once count one after the other (QA 18 Dec E-CR3)
    const n = await tx.selectFrom("work_offers").select((eb) => eb.fn.countAll<number>().as("n")).where("person_id", "=", actor.personId).executeTakeFirstOrThrow();
    if (Number(n.n) >= MAX_OFFERS) throw new Refused(`Up to ${MAX_OFFERS} things on your work card; take one off first.`, "full");
    const id = uuidv7();
    await tx.insertInto("work_offers").values({ id, person_id: actor.personId, title: input.title, price_minor: minor.toString(), currency: input.currency, unit: input.unit, position: Number(n.n) }).execute();
    await emit({ name: "work_card.offer_added", subjectType: "person", subjectId: actor.personId, data: { offerId: id } });
    return did(`Added: ${input.title}, ${fmt(minor, input.currency)} ${UNITS[input.unit]}.`, { href: "/settings/work-card" });
  },
});

export const removeOffer = defineAct({
  name: "records.removeOffer",
  input: z.object({ offerId: z.string().uuid() }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const r = await tx.deleteFrom("work_offers").where("id", "=", input.offerId).where("person_id", "=", actor.personId).executeTakeFirst();
    if (!Number(r.numDeletedRows)) throw new Refused("No such line on your work card.", "not-found");
    await emit({ name: "work_card.offer_removed", subjectType: "person", subjectId: actor.personId, data: { offerId: input.offerId } });
    return did("Taken off your work card.", { href: "/settings/work-card" });
  },
});
