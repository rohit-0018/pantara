// Import contacts (design/42 C2): a LinkedIn Connections.csv, a Google or Outlook CSV, a phone's vCard, or a pasted list. A person whose
// email, phone or handle is already known joins that contact (their new handles added, never a second contact); the rest are added.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { parseImport } from "../handles";
import { ImportInput } from "../schema";
import { holderOf, keepHandle, companyByEmail } from "./load";

const CAP = 5000;
const FORMAT = { vcard: "vCard", csv: "CSV", list: "list" } as const;

export const importContacts = defineAct({
  name: "crm.import",
  input: ImportInput,
  requires: "company",
  rate: { gate: "crm.import", subject: (_i, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const companyId = actor.companyId!;
    const { rows, format } = parseImport(input.text);
    if (!rows.length) throw new Refused("Nobody could be read from that. Use LinkedIn's Connections.csv, a contacts CSV with a header row, a .vcf file, or one person a line.", "empty");
    const have = Number((await tx.selectFrom("crm_contacts").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).executeTakeFirstOrThrow()).n);
    const scope = input.private ? actor.personId : "team";
    let added = 0, joined = 0, skipped = 0;
    for (const r of rows) {
      let at: string | null = null;
      for (const h of r.handles) { at = await holderOf(tx, companyId, scope, h.channel, h.value); if (at) break; }
      if (at) {
        const c = { id: at, company_id: companyId, private: input.private, owner_person_id: actor.personId };
        let more = 0;
        for (const h of r.handles) if (!(await holderOf(tx, companyId, scope, h.channel, h.value)) && (await keepHandle(tx, c, h.channel, h.value, `import:${format}`))) more++;
        if (r.headline || r.org) await tx.updateTable("crm_contacts").set((eb) => ({ headline: eb.fn.coalesce("headline", eb.val(r.headline ?? null)), org: eb.fn.coalesce("org", eb.val(r.org ?? null)) })).where("id", "=", at).execute();
        if (more) joined++; else skipped++;
        continue;
      }
      if (have + added >= CAP) { skipped++; continue; }
      const id = uuidv7();
      const linked = await companyByEmail(tx, r.handles.find((h) => h.channel === "email")?.value);
      await tx.insertInto("crm_contacts").values({ id, company_id: companyId, owner_person_id: actor.personId, private: input.private, name: r.name, headline: r.headline ?? null, org: r.org ?? null, linked_company_id: linked }).execute();
      const c = { id, company_id: companyId, private: input.private, owner_person_id: actor.personId };
      for (const h of r.handles) await keepHandle(tx, c, h.channel, h.value, `import:${format}`);
      added++;
    }
    await emit({ name: "contacts.imported", subjectType: "company", subjectId: companyId, data: { format, added, joined, skipped } });
    const parts = [`${added} added`, joined ? `${joined} joined to people you had` : null, skipped ? `${skipped} already there` : null].filter(Boolean).join(", ");
    return did(`Read ${rows.length} from the ${FORMAT[format]}: ${parts}.`, { href: "/contacts/all" });
  },
});
