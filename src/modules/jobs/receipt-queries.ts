// A receipt for every finished job (Checklist 50, Part 5 items 67-68): what was asked, who did it, who checked it and which checks passed,
// what was paid and when, and the result measured afterwards. Built from what happened here, never typed: the job, its criteria ticks and
// confirmation, its hold's release, and for website work the website check before and after. Whoever may see the job sees its receipt.
import { db } from "@/core/db/client";
import { jobByCode, criterionTicksOf, confirmationsOf, type Viewer } from "./queries";

const FINISHED = new Set(["confirmed", "paid"]);
const SITE_FIELDS = new Set(["FE", "DS", "GR"]);

export type Receipt = {
  code: string; title: string; asked: { scope: string; criteria: string[] };
  doneBy: { name: string; handle: string | null; kind: "company" | "ai" | "in_house" } | null;
  checks: { text: string; passed: boolean; by: string[] }[]; confirmedBy: { name: string; at: Date } | null;
  paid: { minor: bigint; currency: string; at: Date | null; held: boolean } | null;
  measured: { says: string; before: number | null; after: number | null; href: string | null } | null;
  postedAt: Date | null; finishedAt: Date | null;
};

export async function receiptOf(code: string, viewer: Viewer): Promise<Receipt | null> {
  const job = await jobByCode(code, viewer);
  if (!job || !FINISHED.has(job.state)) return null;
  const [ticks, confirms, holder, hold] = await Promise.all([
    criterionTicksOf(job.id, viewer), confirmationsOf(job.id),
    job.holder_company_id ? db().selectFrom("companies").select(["name", "handle"]).where("id", "=", job.holder_company_id).executeTakeFirst() : null,
    db().selectFrom("holds").select(["amount", "currency", "state", "released_at"]).where("job_id", "=", job.id).where("state", "<>", "failed").orderBy("created_at", "desc").limit(1).executeTakeFirst(),
  ]);
  const criteria = (Array.isArray(job.criteria) ? job.criteria : []) as ({ text: string } | string)[];
  const texts = criteria.map((c) => (typeof c === "string" ? c : c.text));
  const confirmedAt = job.confirmed_at ? new Date(job.confirmed_at as unknown as string) : null;
  // website work: the company's website check before the job was posted and the first one after it was confirmed
  let measured: Receipt["measured"] = null;
  if (SITE_FIELDS.has(job.field_id) && confirmedAt) {
    const scans = await db().selectFrom("visibility_scans").select(["findings", "done_at", "site"]).where("company_id", "=", job.company_id).where("state", "=", "done").orderBy("done_at").execute();
    const score = (s: (typeof scans)[number]) => ((s.findings ?? {}) as { score?: number }).score ?? null;
    const posted = job.posted_at ? new Date(job.posted_at as unknown as string) : confirmedAt;
    const before = [...scans].reverse().find((s) => s.done_at && new Date(s.done_at as unknown as string) <= posted);
    const after = scans.find((s) => s.done_at && new Date(s.done_at as unknown as string) > confirmedAt);
    if (before || after) measured = { before: before ? score(before) : null, after: after ? score(after) : null, href: after?.site ? `/seo/site?site=${encodeURIComponent(after.site)}` : null,
      says: after ? `Website check: ${before ? `${score(before)}/100 before, ` : ""}${score(after)}/100 after.` : "Measured at the next weekly website check." };
  }
  return {
    code: job.code, title: job.title, asked: { scope: job.description ?? "", criteria: texts },
    doneBy: holder ? { name: holder.name, handle: holder.handle, kind: "company" } : null,
    checks: texts.map((text, i) => { const by = ticks.filter((t) => t.criterion === i); return { text, passed: by.length >= 2 || FINISHED.has(job.state), by: by.map((t) => t.person ?? "Signed") }; }),
    confirmedBy: confirms[0] ? { name: confirms[0].name, at: new Date(confirms[0].at as unknown as string) } : null,
    paid: hold ? { minor: BigInt(hold.amount), currency: hold.currency, at: hold.released_at ? new Date(hold.released_at as unknown as string) : null, held: hold.state !== "released" } : { minor: BigInt(job.price), currency: job.currency, at: null, held: false },
    measured, postedAt: job.posted_at ? new Date(job.posted_at as unknown as string) : null, finishedAt: confirmedAt,
  };
}
