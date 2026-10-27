import { describe, it, expect } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { db } from "@/core/db/client";
import "../events";
import { open, toJob } from "../acts/conversations";
import { thread } from "../queries";
import { threadMarks } from "../inbox-queries";
import { jobByCode } from "@/modules/jobs/queries";
import { CANNOT_TAKE_WORK } from "@/modules/jobs/schema";
import { ThreadPane } from "../ui/inbox/ThreadPane";
import { CutButton } from "../ui/inbox/CutJob";
import { WhyNot } from "@/ui/WhyNot";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
type El = { type: unknown; props: { why?: string; panel?: string; children?: ReactNode } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
async function pane(conversationId: string, me: string) {
  const t = (await thread(conversationId, me))!;
  return walk(ThreadPane({ t, me, tz: { timezone: "Europe/London", dateFormat: "dd MMM yyyy" }, marks: await threadMarks(conversationId, me), fields: [{ id: "PR", name: "Protocol Engineering", open: true }], gate: () => ({ ok: true }), standings: new Map() }));
}

describe("cutting a job from a conversation (Week 3 close F1, F11)", () => {
  it("the cut job stores the payment terms chosen in the thread, as Post work would", async () => {
    // @spec §Messages · 5; §Posting · 3
    await fields();
    const a = await company(); const b = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Done for 900, paid outside, half up front." }, { actor: a.actor })) as { conversationId: string };
    const out = shows(await toJob({ conversationId, title: "Index the bridge", fieldId: "PR", price: "90000", criteria: ["Subgraph deployed"], paymentTerms: { hold: "none", kinds: ["fiat", "other"], upfrontPct: 50 } }, { actor: a.actor })) as { code: string };
    expect((await jobByCode(out.code, a.actor))!.paymentTerms).toEqual({ hold: "none", kinds: ["fiat", "other"], upfrontPct: 50 });
    // the posting rules hold here too: a GBP price held by Pantara must be payable by bank or card
    expect(await toJob({ conversationId, title: "Index it again", fieldId: "PR", price: "90000", criteria: ["Done"], paymentTerms: { hold: "on_accept", kinds: ["other"], upfrontPct: 0 } }, { actor: a.actor })).toMatchObject({ ok: false, code: "paid-in" });
  });

  it("a thread with a company that cannot take work shows the reason in place of Cut a job from this", async () => {
    // @spec §Messages · 5
    await fields();
    const a = await company(); const b = await company();
    const { conversationId } = shows(await open({ toCompanyId: b.co.id, body: "Shall we?" }, { actor: a.actor })) as { conversationId: string };
    const live = await pane(conversationId, a.co.id);
    expect(live.some((e) => e.type === CutButton && !e.props.panel)).toBe(true);
    expect(live.some((e) => e.type === WhyNot && e.props.why === CANNOT_TAKE_WORK)).toBe(false);
    await db().updateTable("companies").set({ state: "suspended" }).where("id", "=", b.co.id).execute();
    const paused = await pane(conversationId, a.co.id);
    expect(paused.some((e) => e.type === CutButton && !e.props.panel)).toBe(false);
    expect(paused.some((e) => e.type === WhyNot && e.props.why === CANNOT_TAKE_WORK)).toBe(true);
  });
});
