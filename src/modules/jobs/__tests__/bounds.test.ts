// What a job, an availability and a document may say about money and time (25 I-4, I-8), and the text an act stores (25 I-3).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { JobBody, CounterOfferInput, PostFromTemplateInput } from "../schema";
import { ToJobInput } from "@/modules/messages/schema";
import { AvailabilityInput } from "@/modules/network/schema";
import { UploadDocumentInput } from "@/modules/records/schema";
import { SavePlanInput } from "@/modules/studio/schema";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Audit the bridge contracts", description: "Two contracts, one week.", fieldId: "PR", price: "125000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Report delivered" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
const says = (r: { success: boolean; error?: { issues: { message: string }[] } }) => (r.success ? null : r.error!.issues[0]!.message);

async function poster() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("a job's price (25 I-4)", () => {
  it("is more than zero and at most 10,000,000.00, wherever a price is taken", () => {
    expect(says(JobBody.safeParse(body({ price: "0" })))).toBe("The price must be more than zero.");
    expect(says(JobBody.safeParse(body({ price: "999999999999999" })))).toBe("The price can be at most 10,000,000.");
    expect(JobBody.safeParse(body({ price: "1000000000" })).success).toBe(true); // 10,000,000.00 exactly
    expect(JobBody.safeParse(body({ price: "1" })).success).toBe(true);
    expect(says(CounterOfferInput.safeParse({ jobId: crypto.randomUUID(), price: "0" }))).toBe("The price must be more than zero.");
    expect(says(PostFromTemplateInput.safeParse({ templateId: crypto.randomUUID(), price: "1000000001" }))).toBe("The price can be at most 10,000,000.");
    expect(says(ToJobInput.safeParse({ conversationId: crypto.randomUUID(), title: "Index", fieldId: "PR", price: "0", criteria: ["Done"] }))).toBe("The price must be more than zero.");
    const row = { seq: 1, title: "Row one", fieldId: "PR", price: "1000000001" };
    expect(says(SavePlanInput.safeParse({ planId: crypto.randomUUID(), rows: [row] }))).toBe("The price can be at most 10,000,000.");
  });

  it("a £0 job with its hold on posting is refused by the act, so no £0 hold is ever pending", async () => {
    const { actor } = await poster();
    expect(await post(body({ price: "0" }), { actor })).toMatchObject({ ok: false, code: "input", field: "price" });
    expect(await post(body({ price: "9999999999999" }), { actor })).toMatchObject({ ok: false, code: "input", field: "price" });
  });
});

describe("dates (25 I-8)", () => {
  it("a deadline is a readable date in the future and within five years; one that does not parse is refused in words, not dropped", () => {
    expect(says(JobBody.safeParse(body({ deadline: "9999-12-31T10:00:00Z" })))).toBe("The deadline must be within 5 years.");
    expect(says(JobBody.safeParse(body({ deadline: "+275760-09-13T00:00:00.000Z" })))).toBe("The deadline must be within 5 years.");
    expect(says(JobBody.safeParse(body({ deadline: "tomorrow" })))).toBe("The deadline is not a date. Pick one from the calendar.");
    expect(says(JobBody.safeParse(body({ deadline: new Date(Date.now() - 60_000) })))).toBe("The deadline must be in the future.");
    expect(JobBody.safeParse(body({ deadline: new Date(Date.now() + 4 * 365 * 86400_000) })).success).toBe(true);
    expect(JobBody.safeParse(body({ deadline: null })).success).toBe(true); // no deadline stays a choice
  });

  it("availability until and a document's valid-until are not already over", () => {
    expect(says(AvailabilityInput.safeParse({ available: true, until: "2020-01-01" }))).toBe("The until date has already passed.");
    expect(AvailabilityInput.safeParse({ available: true, until: new Date().toISOString().slice(0, 10) }).success).toBe(true); // today still counts
    expect(says(UploadDocumentInput.safeParse({ kind: "licence", title: "SRA certificate", validUntil: "2001-05-01" }))).toBe("The valid-until date has already passed.");
    expect(says(UploadDocumentInput.safeParse({ kind: "licence", title: "SRA certificate", validUntil: "soon" }))).toBe("The valid-until date is not a date. Pick one from the calendar.");
    expect(UploadDocumentInput.safeParse({ kind: "licence", title: "SRA certificate", validUntil: tomorrow() }).success).toBe(true);
  });
});

describe("the text an act stores (25 I-3)", () => {
  it("a title and description lose their bidi overrides and zero-width characters before they are written", async () => {
    const { actor } = await poster();
    const out = await post(body({ title: "R25X ‮gnp.exe‬ fix", description: "zw​‍sp e" + "́".repeat(9), paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }), { actor });
    if (!out.ok) throw new Error(out.says);
    const job = await db().selectFrom("jobs").select(["title", "description"]).where("code", "=", (out.shows as { code: string }).code).executeTakeFirstOrThrow();
    expect(job.title).toBe("R25X gnp.exe fix");
    expect(job.description).toBe("zwsp é́́́");
  });
});
