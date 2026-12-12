// network.scan / network.watchScans — client status 2026-12-07 ("Network: scans for suppliers, partners and opportunities"; always-on
// monitoring, "recurring checks beyond these two"). A scan reads Pantara's own rows (scan-queries.ts) and keeps what it found for the
// company; the newest SCANS_KEPT are kept, so the next scan can say what is new. Switched on, the hourly network.watch job scans again
// every week (jobs.ts) and tells the member only when it found something new.
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { fmtDate } from "@/core/when";
import type { Tx } from "@/core/db/client";
import { ScanInput, WatchScansInput } from "../schema";
import { scanFor, keyOf, SCANS_KEPT, WATCH_MS, type Finding, type ScanKind } from "../scan-queries";

const WORDS: Record<ScanKind, [string, string]> = { supplier: ["supplier", "suppliers"], partner: ["partner", "partners"], opening: ["open job", "open jobs"], buyer: ["buyer", "buyers"] };
/** "2 suppliers, 1 open job": every kind, or only those with any (`some`). */
export function countsSaid(findings: Pick<Finding, "kind">[], some = false) {
  return (Object.keys(WORDS) as ScanKind[]).map((k) => { const n = findings.filter((f) => f.kind === k).length; return some && !n ? null : `${n} ${WORDS[k][n === 1 ? 0 : 1]}`; })
    .filter((x): x is string => !!x).join(", ");
}

/** Keeps one scan and drops the oldest past SCANS_KEPT; returns its id and what it found that the scan before did not (all of it, the
 *  first time). For the act and the weekly job (jobs.ts), each in its own transaction. */
export async function keepScan(t: Tx, companyId: string, personId: string, scan: Awaited<ReturnType<typeof scanFor>>, weekly = false) {
  const before = await t.selectFrom("network_scans").select("findings").where("company_id", "=", companyId).orderBy("created_at", "desc").orderBy("id", "desc").limit(1).executeTakeFirst();
  const id = uuidv7();
  await t.insertInto("network_scans").values({ id, company_id: companyId, person_id: personId, findings: JSON.stringify(scan.findings), read: JSON.stringify(scan.read), weekly }).execute();
  await t.deleteFrom("network_scans").where("company_id", "=", companyId)
    .where("id", "not in", t.selectFrom("network_scans").select("id").where("company_id", "=", companyId).orderBy("created_at", "desc").orderBy("id", "desc").limit(SCANS_KEPT)).execute();
  const seen = before ? new Set((before.findings as Finding[]).map(keyOf)) : null;
  return { id, fresh: seen ? scan.findings.filter((f) => !seen.has(keyOf(f))) : scan.findings, first: !before };
}

export const scanNetwork = defineAct({
  name: "network.scan",
  input: ScanInput,
  requires: "company",
  rate: { gate: "network.scan", subject: (_, a) => a.companyId ?? a.personId },
  async run({ actor, tx, emit }) {
    may(actor, "company.act", null);
    const scan = await scanFor(actor), { findings, read } = scan;
    const { id } = await keepScan(tx, actor.companyId!, actor.personId, scan);
    const count = (k: ScanKind) => findings.filter((f) => f.kind === k).length;
    await emit({ name: "network.scanned", subjectType: "company", subjectId: actor.companyId!, data: { scanId: id, suppliers: count("supplier"), partners: count("partner"), openings: count("opening"), buyers: count("buyer") } });
    if (!read.does.length && !read.buys.length) return did("Nothing to scan from yet: tick the fields you work in on Settings, or post a job, and scan again.", { href: "/network#scan", shows: { scanId: id } });
    return did(findings.length ? `Scanned: ${countsSaid(findings)}.` : "Scanned: nobody matched yet. The scan reads the directory and the open Market, so it finds more as Pantara grows.", { href: "/network#scan", shows: { scanId: id } });
  },
});

export const watchScans = defineAct({
  name: "network.watchScans",
  input: WatchScansInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const co = actor.companyId!;
    await emit({ name: "network.watch_set", subjectType: "company", subjectId: co, data: { on: input.on } });
    if (!input.on) {
      await tx.deleteFrom("network_watches").where("company_id", "=", co).execute();
      return did("Your network is no longer scanned every week.", { href: "/network#scan" });
    }
    // whoever switches it on is the one told, and the week starts again from now
    const next = new Date(Date.now() + WATCH_MS), row = { person_id: actor.personId, next_at: next };
    await tx.insertInto("network_watches").values({ company_id: co, ...row }).onConflict((oc) => oc.column("company_id").doUpdateSet(row)).execute();
    return did(`Your network is scanned every week, next on ${fmtDate(next, actor.settings)}. You are told when it finds something new.`, { href: "/network#scan" });
  },
});
