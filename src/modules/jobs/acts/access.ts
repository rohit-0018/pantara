// jobs.setAccess — what the worker needs access to, each line given or not (Checklist 52.3, design/53). The owner gives the access through
// their connections or directly and ticks it here; an empty list says nothing is needed. Before someone is approved, and while they work.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { notifyCompany } from "@/core/notify";
import { SetAccessInput, STATE_LABEL } from "../schema";

const LIVE = new Set(["open", "accepted", "delivered"]);

export const setAccess = defineAct({
  name: "jobs.setAccess",
  input: SetAccessInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const job = await tx.selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "state", "access"]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (!LIVE.has(job.state)) throw new Refused(`A ${STATE_LABEL[job.state] ?? job.state} job needs no access any more.`, "not-live");
    const lines = input.lines.map((l) => ({ what: l.what, connector: l.connector ?? null, given: l.given }));
    const seen = new Set<string>();
    for (const l of lines) { const k = l.what.toLowerCase(); if (seen.has(k)) throw new Refused(`"${l.what}" is listed twice.`, "input"); seen.add(k); }
    const before = Array.isArray(job.access) ? (job.access as { what: string; given: boolean }[]) : [];
    await tx.updateTable("jobs").set({ access: JSON.stringify(lines) }).where("id", "=", job.id).execute();
    const newly = lines.filter((l) => l.given && !before.some((b) => b.what === l.what && b.given)).map((l) => l.what);
    const ev = await emit({ name: "job.access_set", subjectType: "job", subjectId: job.id, data: { code: job.code, lines: lines.length, given: lines.filter((l) => l.given).length } });
    // the worker hears what was just given, so they never wait on a login they already have
    if (job.holder_company_id && newly.length) await notifyCompany(tx, job.holder_company_id, { category: "jobs", kind: "job.access_set", title: `Access given for ${job.code}`, body: newly.join(" · ").slice(0, 240), href: `/jobs/${job.code}#ready`, eventId: ev.id });
    const open = lines.filter((l) => !l.given).length;
    return did(!lines.length ? "Saved: the worker needs no access." : open ? `Saved. ${open} still to give.` : "Saved: everything they need is given.", { href: `/jobs/${job.code}#ready` });
  },
});
