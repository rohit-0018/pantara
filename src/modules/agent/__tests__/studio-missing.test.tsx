import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/app/_actions/agent", () => ({ openProjectAction: async () => null, startTemplateAction: async () => null, templateCardAction: async () => null, switchBranchAction: async () => null }));

import { projectScope, projectMissingLine } from "../queries";
import { StudioChat } from "../ui/StudioChat";

const LINE = "That project is not one of yours to read.";
const studio = (missing: string | null) => renderToStaticMarkup(
  <StudioChat missing={missing} threads={[]} threadId={null} turns={[]} proposals={{}} starters={[]} cost={{ turn: 1, cut: 1, balance: 10 }} gate={{ ok: true }}
    canvas={null} plans={[]} sections={{}} pins={{ thread: [], project: [], job: [] }} projects={[]} work={[]} scope={null} jobScope={null} />);

describe("/studio?project= that does not open", () => {
  // @spec QA 2026-12-14 #56, #60 · one plain line for a code not there or another company's; none for one's own
  it("says one line for a missing code and another company's project, none for one's own, on the empty start screen", async () => {
    const me = await makePerson(); const mine = await makeCompany(me.id); const actor = await actorFor(me.id, mine.id, "owner");
    const them = await makePerson(); const theirs = await makeCompany(them.id);
    const own = uuidv7(), other = uuidv7();
    await db().insertInto("projects").values([{ id: own, code: `P-Q${own.slice(-5).toUpperCase()}`, company_id: mine.id, title: "Mine", objective: "" }, { id: other, code: `P-Q${other.slice(-5).toUpperCase()}`, company_id: theirs.id, title: "Theirs", objective: "" }]).execute();
    const line = async (asked: string) => projectMissingLine(asked, await projectScope(asked, actor));
    expect(await line("P-ZZZZZZZ")).toBe(LINE);
    expect(await line(`P-Q${other.slice(-5).toUpperCase()}`)).toBe(LINE);
    expect(await line(`P-Q${own.slice(-5).toUpperCase()}`)).toBeNull();
    expect(projectMissingLine(undefined, null)).toBeNull();
    const shown = studio(LINE);
    expect(shown).toContain(`role="status"`);
    expect(shown).toContain(LINE);
    expect(shown).toContain('id="studio-box"'); // the empty start screen's box, drawn with it
    expect(studio(null)).not.toContain(LINE);
  });
});
