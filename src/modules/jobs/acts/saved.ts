// jobs.saveJob / unsaveJob / saveSearch / deleteSearch — SPEC §The market · 6, 7, U3, U4
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { canReach } from "../reach";
import { searchMatches } from "../queries";
import { searchKey, type SavedSearchParams } from "../search-href";
import { planFor, biggerPlan, lockForCaps } from "@/core/plans";
import { JobIdInput, SaveSearchInput, SearchIdInput } from "../schema";

export const saveJob = defineAct({
  name: "jobs.saveJob",
  input: JobIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["id", "code", "visibility", "society_id", "direct", "company_id", "holder_company_id", "field_id"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job || !(await canReach(tx, actor.companyId!, job))) throw new Refused("No such job.", "not-found"); // a society's job outside the room, a direct offer to somebody else
    await tx.insertInto("saved_jobs").values({ company_id: actor.companyId!, job_id: job.id, person_id: actor.personId }).onConflict((oc) => oc.doNothing()).execute();
    return did("Saved. Find it under Market → Saved.", { href: `/jobs/${job.code}` });
  },
});

export const unsaveJob = defineAct({
  name: "jobs.unsaveJob",
  input: JobIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await tx.deleteFrom("saved_jobs").where("company_id", "=", actor.companyId!).where("job_id", "=", input.jobId).execute();
    return did("Removed from your saved jobs.");
  },
});

export const saveSearch = defineAct({
  name: "jobs.saveSearch",
  input: SaveSearchInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await lockForCaps(tx, actor.companyId!); // counted under the company's lock, so two saves at once cannot pass the cap (review W3-close)
    const kept = await tx.selectFrom("saved_searches").select(["name", "params", "person_id"]).where("company_id", "=", actor.companyId!).execute();
    // the same filters kept twice by one person would send them every alert twice; a colleague's copy is theirs, alerts go to who saved it
    const same = kept.find((k) => k.person_id === actor.personId && searchKey(k.params as SavedSearchParams) === searchKey(input.params));
    if (same) throw new Refused(`You already keep this search, as "${same.name}". Open it on Saved.`, "duplicate", { href: "/market/saved" });
    const plan = await planFor(tx, actor.companyId!); // Free 3, Operator 20, House no limit (Plans p2 "Saved searches and alerts")
    if (kept.length >= plan.caps.searches) throw new Refused(`${plan.name} keeps ${plan.caps.searches} saved searches for a company, your colleagues' included, and yours has ${kept.length}. Remove one, or move to ${await biggerPlan(tx, "searches", plan.caps.searches)} on Plans.`, "too-many", { href: "/market/saved" }); // one cap per company, said as such (walkthrough 2026-10-24 M8)
    // counted now, so Saved shows how many match from the first look rather than 0 until the next run; jobs already posted are not "new".
    // In this transaction: a second connection taken here starved the pool when saves queued on the lock (review W3-close)
    const rows = await searchMatches(input.params, actor, tx);
    const id = uuidv7(); const now = new Date();
    await tx.insertInto("saved_searches").values({ id, company_id: actor.companyId!, person_id: actor.personId, name: input.name, params: JSON.stringify(input.params), last_run_at: now, last_seen_count: rows.length, seen_until: now }).execute();
    return did(`Saved as "${input.name}". ${plan.features.instant_alerts ? "You are told at once when something new matches." : "You are told once a day when something new matches."}`, { href: "/market/saved", shows: { searchId: id } });
  },
});

export const deleteSearch = defineAct({
  name: "jobs.deleteSearch",
  input: SearchIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await tx.deleteFrom("saved_searches").where("id", "=", input.searchId).where("company_id", "=", actor.companyId!).execute();
    return did("Search removed.", { href: "/market/saved" });
  },
});
