// projects.editVentureBrief / proposeVentureBrief / decideVentureBrief: the venture brief (design/39). The owner writes it; Pantara AI
// proposes changes the owner accepts or dismisses, so nothing the model says lands in the brief unseen.
import { defineAct, did } from "@/core/act";
import { Refused, isDbError } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { EditVentureBriefInput, ProposeVentureBriefInput, DecideVentureBriefInput, SetProjectInstructionsInput, SHARED_BY_DEFAULT, DECISIONS, LABEL, decisionsOf, type Section, type Decision } from "../venture";

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id });
  return p;
}

const COLUMN: Record<Section, "what" | "audience" | "positioning" | "brand_name" | "voice"> = { what: "what", audience: "audience", positioning: "positioning", brand_name: "brand_name", voice: "voice" };

const ALREADY = (s: Section | "decision") => `That change to the brief's ${LABEL[s].toLowerCase()} is already waiting for your yes on the project page.`;

/** The brief's row, made empty the first time it is written to. */
async function briefRow(tx: Tx, projectId: string, companyId: string) {
  await tx.insertInto("venture_briefs").values({ project_id: projectId, company_id: companyId, shared: SHARED_BY_DEFAULT }).onConflict((oc) => oc.column("project_id").doNothing()).execute();
  return tx.selectFrom("venture_briefs").selectAll().where("project_id", "=", projectId).forUpdate().executeTakeFirstOrThrow();
}

export const editVentureBrief = defineAct({
  name: "projects.editVentureBrief",
  input: EditVentureBriefInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const b = await briefRow(tx, p.id, p.company_id);
    // a decision kept as it was keeps the day it was made
    const before = decisionsOf(b.decisions);
    const now = new Date().toISOString();
    const decisions: Decision[] | undefined = input.decisions?.filter(Boolean).map((t) => before.find((d) => d.text === t) ?? { text: t, at: now });
    const set = {
      ...(input.what !== undefined && { what: input.what }), ...(input.audience !== undefined && { audience: input.audience }),
      ...(input.positioning !== undefined && { positioning: input.positioning }), ...(input.brandName !== undefined && { brand_name: input.brandName }),
      ...(input.voice !== undefined && { voice: input.voice }), ...(decisions && { decisions: JSON.stringify(decisions) }),
      ...(input.shared && { shared: [...new Set(input.shared)] }),
    };
    await tx.updateTable("venture_briefs").set({ ...set, updated_by: actor.personId, updated_at: new Date() }).where("project_id", "=", p.id).execute();
    await emit({ name: "project.venture_brief_edited", subjectType: "project", subjectId: p.id, data: { fields: Object.keys(set) } });
    return did(`The brief for ${p.title} is saved. Pantara AI reads it in this project's work.`, { href: `/projects/${p.code}#venture-brief` });
  },
});

/** The project's standing instructions for Pantara AI (0134, client call 2026-12-07: "shared prompts ... to preserve project context"). Its own
 *  act so the model can never write the directions it follows: tier never (agent/tiers). The brief's edit leaves them as they are. */
export const setProjectInstructions = defineAct({
  name: "projects.setInstructions",
  input: SetProjectInstructionsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const b = await briefRow(tx, p.id, p.company_id);
    const next = input.instructions ?? null;
    if ((b.instructions ?? null) === next) return did(next ? `Pantara AI already follows these instructions in ${p.title}.` : `${p.title} has no instructions for Pantara AI.`, { href: `/projects/${p.code}#venture-brief` });
    await tx.updateTable("venture_briefs").set({ instructions: next, updated_by: actor.personId, updated_at: new Date() }).where("project_id", "=", p.id).execute();
    await emit({ name: "project.instructions_set", subjectType: "project", subjectId: p.id, data: { cleared: !next, chars: next?.length ?? 0 } });
    return did(next ? `Saved. Pantara AI follows these instructions in this project's conversations and in every piece it makes for it.` : `The instructions for ${p.title} are cleared.`, { href: `/projects/${p.code}#venture-brief` });
  },
});

export const proposeVentureBrief = defineAct({
  name: "projects.proposeVentureBrief",
  input: ProposeVentureBriefInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const b = await tx.selectFrom("venture_briefs").selectAll().where("project_id", "=", p.id).executeTakeFirst();
    const said = input.section === "decision" ? decisionsOf(b?.decisions).some((d) => d.text === input.body) : (b?.[COLUMN[input.section]] ?? null) === input.body;
    if (said) throw new Refused(`The brief already says that under ${LABEL[input.section]}.`, "unchanged");
    const waiting = await tx.selectFrom("venture_brief_proposals").select("id").where("project_id", "=", p.id).where("section", "=", input.section).where("body", "=", input.body).where("state", "=", "proposed").executeTakeFirst();
    if (waiting) throw new Refused(ALREADY(input.section), "duplicate", { href: `/projects/${p.code}#venture-brief` });
    const id = uuidv7();
    try {
      await tx.insertInto("venture_brief_proposals").values({ id, project_id: p.id, company_id: p.company_id, section: input.section, body: input.body, why: input.why ?? null, source: "studio", proposed_by: actor.personId }).execute();
    } catch (e) {
      if (isDbError(e, { code: "23505" })) throw new Refused(ALREADY(input.section), "duplicate", { href: `/projects/${p.code}#venture-brief` });
      throw e;
    }
    await emit({ name: "project.venture_brief_proposed", subjectType: "project", subjectId: p.id, data: { proposalId: id, section: input.section } });
    return did(`A change to the brief's ${LABEL[input.section].toLowerCase()} is waiting for your yes on ${p.title}. Nothing changes until you accept it.`, { href: `/projects/${p.code}#venture-brief`, shows: { proposalId: id } });
  },
});

export const decideVentureBrief = defineAct({
  name: "projects.decideVentureBrief",
  input: DecideVentureBriefInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const pr = await tx.selectFrom("venture_brief_proposals").selectAll().where("id", "=", input.proposalId).forUpdate().executeTakeFirst();
    if (!pr) throw new Refused("No such proposal.", "not-found");
    const p = await ownProject(tx, actor, pr.project_id);
    if (pr.state !== "proposed") throw new Refused(`This proposal was already ${pr.state}.`, "decided");
    const section = pr.section as Section | "decision";
    if (input.accept) {
      const b = await briefRow(tx, p.id, p.company_id);
      if (section === "decision") {
        const now = decisionsOf(b.decisions);
        if (now.length >= DECISIONS) throw new Refused(`The brief keeps at most ${DECISIONS} decisions. Remove one on the project page, then accept this.`, "cap");
        await tx.updateTable("venture_briefs").set({ decisions: JSON.stringify([...now, { text: pr.body.slice(0, 300), at: new Date().toISOString() }]), updated_by: actor.personId, updated_at: new Date() }).where("project_id", "=", p.id).execute();
      } else {
        const max = section === "brand_name" ? 120 : section === "voice" ? 800 : 1500;
        await tx.updateTable("venture_briefs").set({ [COLUMN[section]]: pr.body.slice(0, max), updated_by: actor.personId, updated_at: new Date() }).where("project_id", "=", p.id).execute();
      }
    }
    await tx.updateTable("venture_brief_proposals").set({ state: input.accept ? "accepted" : "dismissed", decided_by: actor.personId, decided_at: new Date() }).where("id", "=", pr.id).execute();
    await emit({ name: input.accept ? "project.venture_brief_accepted" : "project.venture_brief_dismissed", subjectType: "project", subjectId: p.id, data: { proposalId: pr.id, section } });
    return did(input.accept ? `The brief's ${LABEL[section].toLowerCase()} is updated on ${p.title}.` : `The proposal is dismissed; the brief for ${p.title} stays as it was.`, { href: `/projects/${p.code}#venture-brief` });
  },
});
