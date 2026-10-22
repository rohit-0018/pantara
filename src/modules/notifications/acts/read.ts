// notifications.read / readAll / setPref — SPEC §Notifications · 2, 4, 5, U3
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { actAs } from "@/modules/accounts/acts/sessions";
import { ReadInput, SetPrefInput, SetPrefAllInput, CATEGORY_LABEL } from "../schema";
import { stillMember, prefsOf } from "../queries";

/** Open a notice: mark it read and, when it is for another company the person is on, act as that company first, so a link to that company's
 *  message, invoice or request opens it rather than a 404 (26 N-2). The switch goes by Switch's own rule (actAs): only a company the person
 *  is an active member of, and only one that may act; otherwise the session stays as it is. Reading is never held back by the terms. */
export const read = defineAct({
  name: "notifications.read",
  input: ReadInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    // a notice hidden from the list (a company the person was removed from, 24 E-2) is not followable either, and stays unread (27 R-7)
    const n = await tx.selectFrom("notifications").select(["id", "href", "read_at", "company_id"]).where("id", "=", input.id).where("person_id", "=", actor.personId).where(stillMember).executeTakeFirst();
    if (!n) throw new Refused("That notice is no longer available.", "not-found");
    if (!n.read_at) await tx.updateTable("notifications").set({ read_at: new Date() }).where("id", "=", n.id).execute();
    if (n.company_id && n.company_id !== actor.companyId) {
      const switched = await actAs(tx, actor, n.company_id, emit).catch((e) => { if (e instanceof Refused) return null; throw e; });
      if (switched) return did(`Read. You are acting as ${switched.name} now.`, { href: n.href, shows: { switched: switched.name } }); // the route carries it past its redirect (27 P-6)
    }
    return did("Read.", { href: n.href });
  },
});

export const readAll = defineAct({
  name: "notifications.readAll",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx }) {
    may(actor, "person.self", null);
    const r = await tx.updateTable("notifications").set({ read_at: new Date() }).where("person_id", "=", actor.personId).where("read_at", "is", null).executeTakeFirst();
    return did(`${Number(r.numUpdatedRows)} marked read.`, { href: "/notifications" });
  },
});

export const setPref = defineAct({
  name: "notifications.setPref",
  input: SetPrefInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (input.category === "security" && (!input.product || input.email === "off")) throw new Refused("Security notices cannot be turned off; they are how you learn about a new device or a password change.", "security-always");
    if (input.category === "security" && input.email !== "each") throw new Refused("Security notices are emailed as each one happens, never batched into a digest: a new device or a password change cannot wait an hour.", "security-always");
    await tx.insertInto("notification_prefs").values({ person_id: actor.personId, category: input.category, product: input.product, email: input.email })
      .onConflict((oc) => oc.columns(["person_id", "category"]).doUpdateSet({ product: input.product, email: input.email })).execute();
    await emit({ name: "notification_pref.changed", subjectType: "person", subjectId: actor.personId, data: input });
    return did(`${CATEGORY_LABEL[input.category]}: ${input.product ? "in the product" : "not in the product"}, ${({ each: "an email for each", digest: "an hourly digest by email", off: "no email" } as const)[input.email]}.`, { href: "/settings#notifications" });
  },
});

export const setPrefAll = defineAct({
  name: "notifications.setPrefAll",
  input: SetPrefAllInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    // the kinds differ and only the switch moved: no email choice is made for them, so none is guessed
    const email = input.email ?? (() => { throw new Refused("Choose how email works for every kind first: each time, an hourly digest, or off.", "email-needed"); })();
    const kinds = (await prefsOf(actor.personId)).map((p) => p.category).filter((c) => c !== "security");
    await tx.insertInto("notification_prefs").values(kinds.map((category) => ({ person_id: actor.personId, category, product: input.product, email })))
      .onConflict((oc) => oc.columns(["person_id", "category"]).doUpdateSet((eb) => ({ product: eb.ref("excluded.product"), email: eb.ref("excluded.email") }))).execute();
    await emit({ name: "notification_pref.changed", subjectType: "person", subjectId: actor.personId, data: { product: input.product, email, categories: kinds } });
    return did(`Every kind of notice: ${input.product ? "in the product" : "not in the product"}, ${({ each: "an email for each", digest: "an hourly digest by email", off: "no email" } as const)[email]}. Security notices still reach you by email each time.`, { href: "/settings#notifications" });
  },
});
