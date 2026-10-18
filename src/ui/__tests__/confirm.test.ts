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
