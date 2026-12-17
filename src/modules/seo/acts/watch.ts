// seo.watchSite — one of the company's checked sites checked again every week, on or off (client call 2026-12-07, always-on monitoring).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { planFor } from "@/core/plans";
import { fmtDate } from "@/core/when";
import { sql } from "kysely";
import { markSwitchedOn } from "@/core/switch-credits";
import { WatchSiteInput } from "../schema";
import { hostOf } from "../report";
import { MAX_WATCHED, WATCH_MS } from "../watch";

export const watchSite = defineAct({
  name: "seo.watchSite",
  input: WatchSiteInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const co = actor.companyId!, host = hostOf(input.site);
    if (!input.on) {
      await tx.deleteFrom("site_watches").where("company_id", "=", co).where("site", "=", input.site).execute();
      await emit({ name: "seo.site_watch_set", subjectType: "company", subjectId: co, data: { site: input.site, on: false } });
      return did(`${host} is no longer checked every week.`, { href: "/seo/site" });
    }
    const plan = await planFor(tx, co);
    if (!plan.features.seo_scan) throw new Refused(`Business analytics is part of House. ${plan.name} does not include scans; move to House on Plans to check your site every week.`, "plan", { href: "/premium#plan-house" });
    // only a site already checked: its address is known to answer, its markets are the member's, and the first week has something to compare with
    const last = await tx.selectFrom("visibility_scans").select("markets").where("company_id", "=", co).where("site", "=", input.site).where("state", "=", "done").orderBy("created_at", "desc").limit(1).executeTakeFirst();
    if (!last) throw new Refused(`Check ${host} once first; then it can be checked every week.`, "not-checked");
    await sql`select pg_advisory_xact_lock(hashtext(${`site_watches:${co}`}))`.execute(tx); // two presses at once would both count under the limit
    const others = await tx.selectFrom("site_watches").select("site").where("company_id", "=", co).where("site", "!=", input.site).execute();
    if (others.length >= MAX_WATCHED) throw new Refused(`Up to ${MAX_WATCHED} sites are checked every week. Stop one first.`, "limit");
    const next = new Date(Date.now() + WATCH_MS), row = { person_id: actor.personId, markets: JSON.stringify(last.markets), next_at: next };
    await tx.insertInto("site_watches").values({ company_id: co, site: input.site, ...row }).onConflict((oc) => oc.columns(["company_id", "site"]).doUpdateSet(row)).execute();
    await markSwitchedOn(tx, co, "site_watch", actor.personId); // its credits line was shown once, before (Checklist 43.1)
    await emit({ name: "seo.site_watch_set", subjectType: "company", subjectId: co, data: { site: input.site, on: true } });
    return did(`${host} is checked every week, next on ${fmtDate(next, actor.settings)}. You are told when something changes.`, { href: "/seo/site" });
  },
});
