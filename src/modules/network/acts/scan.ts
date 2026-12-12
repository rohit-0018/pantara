// network.scan — client status 2026-12-07 ("Network: scans for suppliers, partners and opportunities"). Reads Pantara's own rows
// (scan-queries.ts) and keeps what it found for the company; the newest SCANS_KEPT are kept, so the next scan can say what is new.
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { ScanInput } from "../schema";
import { scanFor, SCANS_KEPT, type ScanKind } from "../scan-queries";

const WORDS: Record<ScanKind, [string, string]> = { supplier: ["supplier", "suppliers"], partner: ["partner", "partners"], opening: ["open job", "open jobs"], buyer: ["buyer", "buyers"] };

export const scanNetwork = defineAct({
  name: "network.scan",
  input: ScanInput,
  requires: "company",
  rate: { gate: "network.scan", subject: (_, a) => a.companyId ?? a.personId },
  async run({ actor, tx, emit }) {
    may(actor, "company.act", null);
    const { findings, read } = await scanFor(actor);
    const id = uuidv7();
    await tx.insertInto("network_scans").values({ id, company_id: actor.companyId!, person_id: actor.personId, findings: JSON.stringify(findings), read: JSON.stringify(read) }).execute();
    await tx.deleteFrom("network_scans").where("company_id", "=", actor.companyId!)
      .where("id", "not in", tx.selectFrom("network_scans").select("id").where("company_id", "=", actor.companyId!).orderBy("created_at", "desc").orderBy("id", "desc").limit(SCANS_KEPT)).execute();
    const count = (k: ScanKind) => findings.filter((f) => f.kind === k).length;
    await emit({ name: "network.scanned", subjectType: "company", subjectId: actor.companyId!, data: { scanId: id, suppliers: count("supplier"), partners: count("partner"), openings: count("opening"), buyers: count("buyer") } });
    if (!read.does.length && !read.buys.length) return did("Nothing to scan from yet: tick the fields you work in on Settings, or post a job, and scan again.", { href: "/network#scan", shows: { scanId: id } });
    const said = (Object.keys(WORDS) as ScanKind[]).map((k) => { const n = count(k); return `${n} ${WORDS[k][n === 1 ? 0 : 1]}`; });
    return did(findings.length ? `Scanned: ${said.join(", ")}.` : "Scanned: nobody matched yet. The scan reads the directory and the open Market, so it finds more as Pantara grows.", { href: "/network#scan", shows: { scanId: id } });
  },
});
