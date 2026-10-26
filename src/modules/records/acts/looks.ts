// records.setVisibility / setSections / setHeadline / pinJob / unpinJob / hideJob / unhideJob / setScoreAudience / setScoreDetail / toggleViewers / attachPersonalProfile — SPEC §How a record looks · 1–3, 5, 6, 10, U1, U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audienceWords, fieldWords } from "@/core/visibility";
import { SetVisibilityInput, SetSectionsInput, SetHeadlineInput, JobIdInput, SetScoreAudienceInput, SetScoreDetailInput, ToggleInput, COMPUTED_SECTIONS } from "../schema";

async function ownDelivery(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], companyId: string, jobId: string) {
  const j = await tx.selectFrom("jobs").select(["id", "code"]).where("id", "=", jobId).where("holder_company_id", "=", companyId).where("state", "in", ["confirmed", "paid"])
    .where("decided_by_operator", "=", false).executeTakeFirst(); // an operator-decided dispute is not on the wall to pin or hide (0024)
  if (!j) throw new Refused("Only a job you delivered and that was confirmed is on your record.", "not-yours");
  return j;
}

export const setVisibility = defineAct({
  name: "records.setVisibility",
  input: SetVisibilityInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.insertInto("record_visibility").values({ company_id: actor.companyId!, field: input.field, audience: input.audience }).onConflict((oc) => oc.columns(["company_id", "field"]).doUpdateSet({ audience: input.audience })).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { visibility: { [input.field]: input.audience } } });
    return did(`${fieldWords(input.field)}: ${input.audience === "nobody" ? "hidden from everyone but you" : `shown to ${audienceWords(input.audience)}`}. Every page that renders your record obeys this.`, { href: "/settings#record" });
  },
});

export const setSections = defineAct({
  name: "records.setSections",
  input: SetSectionsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.deleteFrom("record_sections").where("company_id", "=", actor.companyId!).execute();
    // a computed section is stored shown whatever the form sent: it is not the member's to hide (SPEC §How a record looks · 11, U6)
    const sections = input.sections.map((s) => ({ section: s.section, shown: s.shown || COMPUTED_SECTIONS.includes(s.section) }));
    await tx.insertInto("record_sections").values(sections.map((s, i) => ({ company_id: actor.companyId!, section: s.section, position: i, shown: s.shown }))).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { sections } });
    return did("Sections saved: what shows, and in what order.", { href: "/record" });
  },
});

export const setHeadline = defineAct({
  name: "records.setHeadline",
  input: SetHeadlineInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.updateTable("companies").set({ headline: input.headline || null, summary: input.summary || null }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { headline: !!input.headline, summary: !!input.summary } });
    return did("Headline saved.", { href: "/record" });
  },
});

export const pinJob = defineAct({
  name: "records.pinJob", input: JobIdInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.selectFrom("companies").select("id").where("id", "=", actor.companyId!).forNoKeyUpdate().execute(); // pins at once queue here, so the ceiling and the last position hold (QA W3-10a)
    const j = await ownDelivery(tx, actor.companyId!, input.jobId);
    const n = await tx.selectFrom("record_pins").select((eb) => [eb.fn.countAll<number>().as("n"), eb.fn.max<number | null>("position").as("last")]).where("company_id", "=", actor.companyId!).executeTakeFirstOrThrow();
    if (Number(n.n) >= 5) throw new Refused("Five pins is the ceiling; unpin one first.", "too-many");
    // after the last one: an unpin leaves a gap, so the count could repeat a position (QA W3-10a)
    await tx.insertInto("record_pins").values({ company_id: actor.companyId!, job_id: j.id, position: n.last === null ? 0 : Number(n.last) + 1 }).onConflict((oc) => oc.doNothing()).execute();
    await tx.deleteFrom("record_hidden_jobs").where("company_id", "=", actor.companyId!).where("job_id", "=", j.id).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { pinned: j.code } });
    return did(`${j.code} pinned to the top of your record.`, { href: "/record" });
  },
});
export const unpinJob = defineAct({
  name: "records.unpinJob", input: JobIdInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.deleteFrom("record_pins").where("company_id", "=", actor.companyId!).where("job_id", "=", input.jobId).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { unpinned: input.jobId } });
    return did("Unpinned.", { href: "/record" });
  },
});
export const hideJob = defineAct({
  name: "records.hideJob", input: JobIdInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const j = await ownDelivery(tx, actor.companyId!, input.jobId);
    await tx.insertInto("record_hidden_jobs").values({ company_id: actor.companyId!, job_id: j.id }).onConflict((oc) => oc.doNothing()).execute();
    await tx.deleteFrom("record_pins").where("company_id", "=", actor.companyId!).where("job_id", "=", j.id).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { hidden: j.code } });
    return did(`${j.code} is hidden from public view. It still counts in your score and shows to its counterparty.`, { href: "/record" });
  },
});
export const unhideJob = defineAct({
  name: "records.unhideJob", input: JobIdInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.deleteFrom("record_hidden_jobs").where("company_id", "=", actor.companyId!).where("job_id", "=", input.jobId).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { unhidden: input.jobId } });
    return did("Shown again.", { href: "/record" });
  },
});
export const setScoreAudience = defineAct({
  name: "records.setScoreAudience", input: SetScoreAudienceInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.updateTable("companies").set({ score_audience: input.audience }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { scoreAudience: input.audience } });
    return did(`Your score shows to ${audienceWords(input.audience)}.`, { href: "/settings#record" });
  },
});
export const setScoreDetail = defineAct({
  name: "records.setScoreDetail", input: SetScoreDetailInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.updateTable("companies").set({ score_detail: input.detail }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { scoreDetail: input.detail } });
    return did(input.detail === "full" ? "Others who see your score also see how it is made and what moved it." : "Others who see your score see the figure only. You still see all of it.", { href: "/settings#trust" });
  },
});
export const toggleViewers = defineAct({
  name: "records.toggleViewers", input: ToggleInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.record", null);
    await tx.insertInto("record_view_opt").values({ company_id: actor.companyId!, show_viewers: input.on }).onConflict((oc) => oc.column("company_id").doUpdateSet({ show_viewers: input.on })).execute();
    return did(input.on ? "You will see how many people opened your record, and from where; on Operator and House, who." : "View counts hidden.", { href: "/settings#record" });
  },
});
export const attachPersonalProfile = defineAct({
  name: "records.attachPersonalProfile", input: ToggleInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    await tx.updateTable("companies").set({ personal_profile_attached: input.on }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { personalProfileAttached: input.on } });
    return did(input.on ? "Personal profiles are shown alongside the company record." : "Personal profiles are kept separate.", { href: "/settings#record" });
  },
});
