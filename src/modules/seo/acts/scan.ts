// seo.scan / seo.postProposed — SCOPE §08.1 "Business analysis for corporate profiles, with solutions proposed as bricks or blocks"
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { planFor, underCap, openJobsOf, openJobsNeeded } from "@/core/plans";
import { metered } from "@/core/ports/engine";
import { writeJob } from "@/modules/jobs/acts/post";
import { createProject } from "@/modules/projects/acts/project";
import { JobBody } from "@/modules/jobs/schema";
import { ScanInput, PostProposedInput } from "../schema";
import type { Proposed } from "../analyse";

export const scan = defineAct({
  name: "seo.scan",
  input: ScanInput,
  requires: "company",
  rate: { gate: "support.ticket", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const running = await tx.selectFrom("visibility_scans").select("id").where("company_id", "=", actor.companyId!).where("state", "in", ["queued", "running"]).executeTakeFirst();
    if (running) throw new Refused("A scan is already running; it lands on this page when done.", "already-running");
    const plan = await planFor(tx, actor.companyId!);
    // included on paid plans; on Standard it costs credits (quoted before the member commits, through the engine wrapper)
    const m = plan.features.seo_scan ? { credits: 0 } : await metered({ companyId: actor.companyId!, personId: actor.personId }, "visibility", { site: input.site }, async () => ({ outcome: "answered" as const }));
    const id = uuidv7();
    await tx.insertInto("visibility_scans").values({ id, company_id: actor.companyId!, requested_by: actor.personId, markets: JSON.stringify(input.markets), site: input.site, credits: m.credits }).execute();
    await enqueue("seo.scan", { scanId: id }, { tx });
    await emit({ name: "seo.scan_requested", subjectType: "company", subjectId: actor.companyId!, data: { scanId: id, site: input.site, credits: m.credits } });
    return did(`Scanning ${input.site}. Findings and proposed jobs land here within a minute.${m.credits ? ` ${m.credits} credits used.` : ""}`, { href: "/seo", shows: { scanId: id } });
  },
});

export const postProposed = defineAct({
  name: "seo.postProposed",
  input: PostProposedInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const s = await tx.selectFrom("visibility_scans").selectAll().where("id", "=", input.scanId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    if (!s || s.state !== "done" || !s.proposed_jobs) throw new Refused("No finished scan with proposals.", "not-found");
    const all = s.proposed_jobs as Proposed[];
    const chosen = input.seqs?.length ? all.filter((p) => input.seqs!.includes(p.seq)) : all;
    if (!chosen.length) throw new Refused("Tick at least one proposed job.", "none");
    if (input.price <= 0n) throw new Refused("Set a price for each job; the scan never invents one.", "unpriced");
    // room for every pick, checked once before any is written (verify-CD COULD-5)
    await underCap(tx, actor.companyId!, "open_jobs", await openJobsOf(tx, actor.companyId!), "open jobs at once", openJobsNeeded("These picks post", chosen.length, "Tick fewer"));
    const posted: { seq: number; jobId: string; code: string }[] = [];
    for (const p of chosen) {
      const body = JobBody.parse({ title: p.title, description: `From the visibility scan of ${s.site}: ${(p.from ?? []).join(", ") || "the checklist"}.`, fieldId: p.field ?? p.fieldId, price: input.price.toString(), currency: "GBP", criteria: p.criteria.map((text) => ({ text })), paymentTerms: {}, visibility: "public" });
      const out = await writeJob(tx, actor, body);
      await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: body.paymentTerms.hold, scanId: s.id } });
      posted.push({ seq: p.seq, ...out });
    }
    let project: { id: string; code: string } | null = null;
    if (posted.length > 1) project = await createProject(tx, actor, { title: `Visibility of ${new URL(s.site!).hostname}`, objective: `Fix what the scan found at ${s.site}`, jobIds: posted.map((x) => x.jobId) });
    await emit({ name: "seo.proposals_posted", subjectType: "company", subjectId: actor.companyId!, data: { scanId: s.id, jobs: posted.map((x) => x.code), project: project?.code ?? null } });
    return did(project ? `Posted ${posted.length} jobs as project ${project.code}.` : `Posted ${posted[0]!.code}.`, { href: project ? `/projects/${project.code}` : `/jobs/${posted[0]!.code}`, shows: { jobs: posted, project } });
  },
});
