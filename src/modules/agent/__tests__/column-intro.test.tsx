// @spec call 2026-12-07 · an empty project column says what it is for, with at most three asks and Add a job
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/projects/P-1", useSearchParams: () => new URLSearchParams() }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { StudioColumn, COLUMN_LEAD } from "../ui/StudioColumn";

const column = (turns: never[]) => renderToStaticMarkup(<StudioColumn projectId="p1" title="Bakery" suggestions={["How is it moving?", "What is late?", "What is unpaid?", "A fourth one"]} thread={{ id: null, turns, proposals: {} }} />);

describe("the project column's intro", () => {
  it("an empty column leads with what to ask, three asks and Add a job", () => {
    const html = column([]);
    expect(html).toContain(COLUMN_LEAD);
    const list = /<ul aria-label="Start with"[^>]*>([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? "";
    expect(list.match(/<button/g)?.length).toBe(4);
    expect(list).not.toContain("A fourth one");
    expect(list).toContain("Add a job");
  });
});
