import { describe, it, expect, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import type { Actor } from "@/core/session";

const as = vi.hoisted(() => ({ actor: null as Actor | null }));
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, redirect: (to: string) => { throw new Error(`redirect ${to}`); }, usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import AiAnswersPage from "@/app/(member)/seo/ai/page";
import { ForProject } from "../ui/ForProject";
import { db } from "@/core/db/client";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

type El = { type: unknown; props: Record<string, unknown> & { children?: ReactNode } };
const walk = (n: ReactNode, out: El[] = []): El[] => {
  if (Array.isArray(n)) n.forEach((c) => walk(c, out));
  else if (isValidElement(n)) { out.push(n as El); walk((n.props as El["props"]).children, out); }
  return out;
};
const NOT_YOURS = "That project is not one of yours to read.";
const says = (els: El[]) => els.some((e) => e.props.children === NOT_YOURS);

describe("/seo/ai opened for a project", () => {
  it("another company's ?project= says it is not yours and names nothing of it; your own is named, without that line", async () => {
    // @spec QA 2026-12-14 #60 · "That project is not one of yours to read"
    const theirs = await makeCompany((await makePerson()).id, { name: "Theirs" });
    const p = await makePerson(); const mine = await makeCompany(p.id, { name: "Mine" });
    const [their, own] = [crypto.randomUUID(), crypto.randomUUID()];
    await db().insertInto("projects").values([
      { id: their, code: `P-T${their.slice(-5).toUpperCase()}`, company_id: theirs.id, title: "Their secret launch", objective: "" },
      { id: own, code: `P-T${own.slice(-5).toUpperCase()}`, company_id: mine.id, title: "Our own launch", objective: "" },
    ]).execute();
    as.actor = await actorFor(p.id, mine.id, "owner");
    for (const asked of [their, `P-T${their.slice(-5).toUpperCase()}`]) {
      const els = walk(await AiAnswersPage({ searchParams: Promise.resolve({ project: asked }) }));
      expect(says(els)).toBe(true);
      expect(els.some((e) => e.type === ForProject)).toBe(false);
    }
    const els = walk(await AiAnswersPage({ searchParams: Promise.resolve({ project: own }) }));
    expect(says(els)).toBe(false);
    expect(els.some((e) => e.type === ForProject)).toBe(true);
  });
});
