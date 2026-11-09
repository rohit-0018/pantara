import { takeRate } from "@/core/money";
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import "@/modules/money/events";
import { post } from "../acts/post";
import { accept } from "../acts/accept";
import { ask } from "../acts/questions";
import { workList } from "../queries";
import { cardMoves } from "../work-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

vi.mock("next/link", () => ({ default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => <a href={href} className={className}>{children}</a> }));
const { Moves } = await import("../ui/work/Moves");

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], hold: "on_accept" | "none") => shows(await post({ title: `A job ${hold}`, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold, kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));

describe("a My Work card makes its fund or answer move in place (walkthrough 2026-10-24 W2)", () => {
  it("Fund it and Answer the question are buttons that open a panel, not links away", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), holder = await company();
    const held = await job(poster.actor, "on_accept"); shows(await accept({ jobId: held.jobId }, { actor: holder.actor }));
    const asked = await job(poster.actor, "none"); shows(await ask({ jobId: asked.jobId, body: "Is the audit scope the two contracts only?" }, { actor: holder.actor }));
    const rows = (await workList(poster.co.id)).rows;
    const x = await cardMoves(rows);
    const fund = rows.find((r) => r.id === held.jobId)!, q = rows.find((r) => r.id === asked.jobId)!;
    expect(fund.move).toMatch(/^fund /); expect(q.move).toBe("answer a question");
    expect(x[fund.id]!.hold?.amount).toBe(BigInt(fund.price) + takeRate(BigInt(fund.price))); // the price and Pantara's fee on top expect(x[q.id]!.question?.body).toContain("two contracts");
    const f = renderToStaticMarkup(<Moves r={fund} actor={poster.actor} x={x[fund.id]} />);
    expect(f).toContain(">Fund it</button>"); expect(f).not.toContain("/money#fund");
    const a = renderToStaticMarkup(<Moves r={q} actor={poster.actor} x={x[q.id]} />);
    expect(a).toContain(">Answer the question</button>"); expect(a).not.toContain("#threads");
    // without what the move needs, the card still links where it is made
    expect(renderToStaticMarkup(<Moves r={fund} actor={poster.actor} />)).toContain('href="/money#fund"');
  });
});
