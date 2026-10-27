import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("next/navigation", () => ({ usePathname: () => "/settings", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { ActForm, confirmLabel } from "../ActForm";

describe("a destructive act asks first, in the page, never with a browser dialog (25 T-1, T-9, T-24, T-27)", () => {
  it("the second press reads Yes, …", () => {
    expect(confirmLabel("Remove")).toBe("Yes, remove");
    expect(confirmLabel("Cancel the plan")).toBe("Yes, cancel the plan");
  });
  it("before the first press the form draws only its own button, no question and no Keep it", async () => {
    const props = { action: (async () => ({ ok: true, says: "Done.", code: "ok" })) as never, submit: "Delete", confirm: "Delete this post? Replies stay.", children: createElement("input", { type: "hidden", name: "postId", value: "x" }) };
    const html = renderToStaticMarkup(createElement(ActForm, props));
    expect(html).toContain(">Delete</button>");
    expect(html).not.toContain("Delete this post?");
    expect(html).not.toContain("Keep it");
    expect(html).not.toContain("confirm(");
  });
});

describe("a press before the page settles is not lost (QA F11: Help's Appeal)", () => {
  it("drawn by the server, the button waits disabled until the form can run", () => {
    const props = { action: (async () => ({ ok: true, says: "Done.", code: "ok" })) as never, submit: "Appeal", children: null };
    const html = renderToStaticMarkup(createElement(ActForm, props));
    expect(html).toMatch(/<button type="submit" disabled=""[^>]*>Appeal<\/button>/);
  });
});

describe("every Withdraw asks first (26 C-25)", () => {
  it("no form in src submits a Withdraw on one press", async () => {
    // a form in a My Work ask panel (`form:` in Asks) already sits behind a press that says what it does, so it asks first too
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === "__tests__" ? [] : walk(p)) : p.endsWith(".tsx") ? [p] : []; });
    const bare = walk(join(process.cwd(), "src")).flatMap((p) => readFileSync(p, "utf8").split("\n").filter((l) => /<ActForm[^>]*submit="Withdraw[^"]*"/.test(l) && !/confirm=/.test(l) && !/^\s*form: /.test(l)).map((l) => `${p}: ${l.trim().slice(0, 120)}`));
    expect(bare).toEqual([]);
  });
});

describe("handing a room's running over and leaving a room ask first (QA W3-8)", () => {
  it("Roster's Hand running over and RoomHero's Leave carry a confirm", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const ui = join(process.cwd(), "src/modules/societies/ui");
    const line = (f: string, submit: string) => readFileSync(join(ui, f), "utf8").split("\n").find((l) => l.includes(`submit="${submit}"`))!;
    expect(line("Roster.tsx", "Hand running over")).toMatch(/confirm=\{`Hand the running of \$\{s\.name\} to \$\{m\.name\}\?/);
    expect(line("RoomHero.tsx", "Leave")).toMatch(/confirm=\{`Leave \$\{s\.name\}\?/);
  });
});
