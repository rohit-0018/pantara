// directory.shortlist / unshortlist — SPEC §Finding a company · 8, U3 (stored per member, l.234)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { ShortlistInput, UnshortlistInput } from "../schema";

export const shortlist = defineAct({
  name: "directory.shortlist",
  input: ShortlistInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    if (input.companyId === actor.companyId) throw new Refused("That is your own company.", "self");
    const target = await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", input.companyId).where("state", "=", "active").executeTakeFirst();
    if (!target) throw new Refused("No such company.", "not-found");
    // two first adds at once make one list: the second waits on the unique index, then reads the first's (review W3-close)
    await tx.insertInto("shortlists").values({ id: uuidv7(), company_id: actor.companyId!, person_id: actor.personId }).onConflict((oc) => oc.columns(["company_id", "person_id"]).doNothing()).execute();
    const list = await tx.selectFrom("shortlists").select("id").where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).executeTakeFirstOrThrow();
    const n = await tx.selectFrom("shortlist_items").select((eb) => eb.fn.countAll<number>().as("n")).where("shortlist_id", "=", list.id).executeTakeFirstOrThrow();
    if (Number(n.n) >= 30) throw new Refused("Thirty on a shortlist is the ceiling; remove one first.", "too-many");
    await tx.insertInto("shortlist_items").values({ shortlist_id: list.id, company_id: target.id, note: input.note ?? null, added_by: actor.personId })
      .onConflict((oc) => oc.columns(["shortlist_id", "company_id"]).doUpdateSet({ note: input.note ?? null })).execute();
    return did(`${target.name} is on your shortlist.`, { href: "/directory/shortlist" });
  },
});

export const unshortlist = defineAct({
  name: "directory.unshortlist",
  input: UnshortlistInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const list = await tx.selectFrom("shortlists").select("id").where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).executeTakeFirst();
    const r = list ? await tx.deleteFrom("shortlist_items").where("shortlist_id", "=", list.id).where("company_id", "=", input.companyId).executeTakeFirst() : null;
    return did(r && Number(r.numDeletedRows) ? "Removed from your shortlist." : "It was not on your shortlist.", { href: "/directory/shortlist" });
  },
});
