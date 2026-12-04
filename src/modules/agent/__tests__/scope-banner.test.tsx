// The Studio's project banner says what a planned project holds, not "0 open · 0 in progress" (deep check 2026-11-28, design/35).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/link", () => ({ default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => <a href={href} className={className}>{children}</a> }));
import { ScopeBanner, planWords } from "../ui/ProjectRows";

const scope = { id: "00000000-0000-7000-8000-000000000001", title: "SEO for the shop", open: 0, working: 0, done: 0, due: null, dueAt: null, worth: "", value: 0, jobs: [] };
describe("the project banner", () => {
  it("a project with nothing posted says how much is planned and what Pantara AI made", () => {
    const b = [{ seq: 1, title: "Audit", ai: false, state: "to post", href: "/studio" }, { seq: 2, title: "Keywords", ai: true, state: "made", href: "/studio" }, { seq: 3, title: "Copy", ai: true, state: "making", href: "/studio" }];
    expect(planWords(b)).toBe("3 planned, none posted yet · Pantara AI made 1 of 2, 1 being made");
    const html = renderToStaticMarkup(<ScopeBanner scope={{ ...scope, bricks: b }} />);
    expect(html).toContain("3 planned"); expect(html).not.toContain("0 open"); // one short figure; the words are its hover (2026-12-03)
    expect(planWords([])).toBe("Nothing planned yet");
    const posted = renderToStaticMarkup(<ScopeBanner scope={{ ...scope, open: 2, working: 1 }} />);
    expect(posted).toContain("0 of 3 done"); expect(posted).toContain('title="2 open, 1 in progress"'); // posted work: one figure, the counts on the hover
  });
});
