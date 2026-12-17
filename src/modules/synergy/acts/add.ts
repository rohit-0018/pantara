// synergy.addSomeone / synergy.removeAdded — adding anyone a member meets (Checklist 93.1, design/59). On Pantara: one tap on their
// profile, their QR code or their @handle, and the links both ways are worked out at once for the "What you could do together" panel. Not on
// Pantara: a name with an email, which sends an invite, or with a link. The "met at" note is the member's alone.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { uuidv7 } from "@/core/ids";
import { queueMail } from "@/core/ports/mailer";
import { AddSomeoneInput, RemoveAddedInput } from "../schema";
import { refreshPair } from "../jobs";

export const addSomeone = defineAct({
  name: "synergy.addSomeone",
  input: AddSomeoneInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const me = actor.companyId!;
    // on Pantara: by company, by handle, or by an email a member signs in with
    let target = input.companyId ? await tx.selectFrom("companies").select(["id", "name", "handle", "state"]).where("id", "=", input.companyId).executeTakeFirst()
      : input.handle ? await tx.selectFrom("companies").select(["id", "name", "handle", "state"]).where("handle", "=", input.handle).executeTakeFirst() : undefined;
    if ((input.companyId || input.handle) && (!target || target.state !== "active")) throw new Refused("Nobody on Pantara answers to that. Check the @handle on their profile, or add them by name and email.", "not-found", { field: "handle" });
    let personId = input.personId ?? null;
    if (!target && input.email) {
      const p = await tx.selectFrom("persons as p").innerJoin("memberships as m", "m.person_id", "p.id").innerJoin("companies as c", "c.id", "m.company_id").select(["p.id as person_id", "c.id", "c.name", "c.handle", "c.state"])
        .where(sql<boolean>`lower(p.email) = ${input.email}`).where("p.deleted_at", "is", null).where("m.removed_at", "is", null).where("c.state", "=", "active").orderBy(sql`c.kind = 'individual'`, "desc").orderBy("m.created_at").executeTakeFirst();
      if (p) { target = { id: p.id, name: p.name, handle: p.handle, state: p.state }; personId = p.person_id; }
    }
    if (target) {
      if (target.id === me) throw new Refused("That is your own company.", "self");
      if (personId && !(await tx.selectFrom("memberships").select("id").where("person_id", "=", personId).where("company_id", "=", target.id).where("removed_at", "is", null).executeTakeFirst())) personId = null;
      const was = await tx.selectFrom("synergy_added").select(["id"]).where("owner_company_id", "=", me).where("added_company_id", "=", target.id).where("removed_at", "is", null).forUpdate().executeTakeFirst();
      const id = was?.id ?? uuidv7();
      if (was) await tx.updateTable("synergy_added").set({ met_at: input.metAt ?? null, ...(personId && { added_person_id: personId }) }).where("id", "=", was.id).execute();
      else await tx.insertInto("synergy_added").values({ id, owner_company_id: me, owner_person_id: actor.personId, added_company_id: target.id, added_person_id: personId, name: input.name ?? null, email: null, link: input.link ?? null, met_at: input.metAt ?? null }).execute();
      await refreshPair(tx, me, target.id); // both directions, before the background run, so the panel shows them now
      await emit({ name: "synergy.added", subjectType: "company", subjectId: target.id, data: { addedId: id, again: !!was } });
      return did(was ? `${target.name} was already in your list; your note is saved.` : `Added ${target.name}. Here is what you could do together.`, { href: `/network/links?with=${target.handle}#together`, shows: { addedId: id, companyId: target.id } });
    }
    // not on Pantara: a name, and an email (an invite goes) or a link
    if (!input.name) throw new Refused("Give their name, and an email or a link.", "input", { field: "name" });
    if (!input.email && !input.link) throw new Refused("Add an email (they get an invite) or a link to them.", "input", { field: "email" });
    if (input.email) {
      const dup = await tx.selectFrom("synergy_added").select("id").where("owner_company_id", "=", me).where(sql<boolean>`lower(email) = ${input.email}`).where("removed_at", "is", null).executeTakeFirst();
      if (dup) throw new Refused("You added that email already. They will show up here when they join.", "already");
    }
    const id = uuidv7();
    await tx.insertInto("synergy_added").values({ id, owner_company_id: me, owner_person_id: actor.personId, name: input.name, email: input.email ?? null, link: input.link ?? null, met_at: input.metAt ?? null, invited_at: input.email ? new Date() : null }).execute();
    if (input.email) await queueMail(tx, { to: input.email, template: "synergy-invite", data: { inviter: actor.personName ?? actor.email, company: actor.companyName ?? "", name: input.name, metAt: input.metAt ?? null } });
    await emit({ name: "synergy.added", subjectType: "company", subjectId: me, data: { addedId: id, invited: !!input.email } });
    return did(input.email ? `Added ${input.name} and sent them an invite. When they join, what you could do together shows here.` : `Added ${input.name}. If they join Pantara, add their email to link them.`, { href: "/network/links#added", shows: { addedId: id } });
  },
});

export const removeAdded = defineAct({
  name: "synergy.removeAdded",
  input: RemoveAddedInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const row = await tx.selectFrom("synergy_added").select(["id", "added_company_id"]).where("id", "=", input.id).where("owner_company_id", "=", actor.companyId!).where("removed_at", "is", null).forUpdate().executeTakeFirst();
    if (!row) throw new Refused("That is not in your list.", "not-found");
    await tx.updateTable("synergy_added").set({ removed_at: new Date() }).where("id", "=", row.id).execute();
    await emit({ name: "synergy.removed", subjectType: "company", subjectId: row.added_company_id ?? actor.companyId!, data: { removedId: row.id } });
    return did("Removed from your list. Nothing is said to them.", { href: "/network/links#added" });
  },
});
