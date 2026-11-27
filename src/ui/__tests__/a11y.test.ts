import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("next/navigation", () => ({ usePathname: () => "/market", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return { default: ({ href, children, ...p }: { href: string; children?: React.ReactNode }) => h("a", { href, ...p }, children) };
});

import { Field, Input } from "../prim";
import { Band } from "../proto";
import { RailNav } from "../RailNav";
import { Says, fieldEl, link, unlink, typingIn } from "../ActForm";
import { menuToClose } from "../MenuEscape";

type Props<C extends (p: never) => unknown> = Omit<Parameters<C>[0], "children">;
const field = (p: Props<typeof Field>, c: React.ReactNode) => createElement(Field, p as Parameters<typeof Field>[0], c);
const band = (p: Props<typeof Band>) => createElement(Band, p as Parameters<typeof Band>[0]);

describe("fields say their hint and error as a description, not as their name (25 X-4, X-13)", () => {
  it("keeps the hint outside the label and points the control at it", () => {
    const html = renderToStaticMarkup(field({ label: "Price", hint: "In pounds: 1250 or 1250.50." }, createElement(Input, { name: "price" })));
    const label = /<label[^>]*>([\s\S]*?)<\/label>/.exec(html)![1]!;
    expect(label).toContain("Price");
    expect(label).not.toContain("In pounds");
    const hintId = /<span id="([^"]+)"[^>]*>In pounds/.exec(html)![1]!;
    expect(html).toContain(`aria-describedby="${hintId}"`);
    expect(html).not.toContain("aria-invalid");
  });
  it("marks the control invalid and describes it with the error", () => {
    const html = renderToStaticMarkup(field({ label: "Price", hint: "In pounds.", error: "Price must be a number." }, createElement(Input, { name: "price", "aria-describedby": "other" })));
    const errId = /<span id="([^"]+)"[^>]*role="alert"[^>]*>Price must be a number/.exec(html)![1]!;
    expect(html).toContain(`aria-describedby="other ${errId}"`);
    expect(html).toContain('aria-invalid="true"');
    expect(html).not.toContain("In pounds");
  });
});

describe("ActForm ties a refusal to its field (25 X-1, X-4)", () => {
  const el = (name: string, type = "text") => { const a = new Map<string, string>(); return { name, type, getAttribute: (k: string) => a.get(k) ?? null, setAttribute: (k: string, v: string) => a.set(k, v), removeAttribute: (k: string) => a.delete(k) }; };
  it("finds the named control, by position when several share a name, never a hidden one", () => {
    const hidden = el("price", "hidden"), price = el("price"), c0 = el("criteria"), c1 = el("criteria");
    const f = { elements: [hidden, price, c0, c1] as unknown as Element[] };
    expect(fieldEl(f, "price")).toBe(price);
    expect(fieldEl(f, "criteria.1")).toBe(c1);
    expect(fieldEl(f, "criteria.7")).toBe(c0);
    expect(fieldEl(f, "nothing")).toBeNull();
  });
  it("adds and takes off its sentence's id without losing a hint's", () => {
    const e = el("price") as unknown as Element;
    e.setAttribute("aria-describedby", "hint");
    link(e, "says"); link(e, "says");
    expect(e.getAttribute("aria-describedby")).toBe("hint says");
    unlink(e, "says");
    expect(e.getAttribute("aria-describedby")).toBe("hint");
    unlink(e, "hint");
    expect(e.getAttribute("aria-describedby")).toBeNull();
  });
  it("leaves focus in a field being typed in; from the button or from nowhere it goes to the sentence", () => {
    const inside = new Set<unknown>();
    const f = { contains: (n: unknown) => inside.has(n) };
    const pw = { tagName: "INPUT", type: "password" }, btn = { tagName: "BUTTON", type: "submit" }, box = { tagName: "INPUT", type: "checkbox" };
    [pw, btn, box].forEach((x) => inside.add(x));
    expect(typingIn(f as never, pw as never)).toBe(true);
    expect(typingIn(f as never, btn as never)).toBe(false);
    expect(typingIn(f as never, box as never)).toBe(false);
    expect(typingIn(f as never, null)).toBe(false);
    expect(typingIn(f as never, { tagName: "INPUT", type: "text" } as never)).toBe(false); // a field of another form
  });
  it("draws the sentence so focus can be put on it", () => {
    const html = renderToStaticMarkup(createElement(Says, { outcome: { ok: false, refused: true, says: "Not that.", code: "x" }, id: "s1" }));
    expect(html).toContain('id="s1"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('aria-live="polite"');
  });
});

describe("headings and the rail (25 X-6, X-12)", () => {
  it("a band is an h2 under the page's h1 unless told otherwise", () => {
    expect(renderToStaticMarkup(band({ title: "Your cuts" }))).toMatch(/<h2[^>]*>Your cuts<\/h2>/);
    expect(renderToStaticMarkup(band({ title: "Inside", level: 3 }))).toMatch(/<h3[^>]*>Inside<\/h3>/);
  });
  it("a rail link reads 'My Work, 4 waiting': the bare number is hidden, and there is no ordinal or mono type at all", () => {
    // @spec Navigation (Kirill's call 2026-11-26): a place is its name; the house has no monospace
    const html = renderToStaticMarkup(createElement(RailNav, { places: [{ label: "My Work", href: "/work", icon: "work" }], badges: { "/work": 4 } }));
    expect(html).not.toMatch(/>0\d<\/span>/);
    expect(html).not.toContain("font-mono");
    expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*>4<\/span>/);
    expect(html.replace(/<!-- -->/g, "")).toContain('<span class="sr-only">, 4 waiting</span>');
    expect(html).not.toContain('aria-label="4 waiting"');
  });
});

describe("Escape shuts a details menu (25 X-8)", () => {
  const body = {};
  it("shuts the menu holding focus, and none when focus is elsewhere", () => {
    const menu = { open: true };
    const inMenu = { closest: (s: string) => (s === "details[data-menu][open]" ? menu : null) };
    const outside = { closest: () => null };
    const all = { length: 1, 0: menu } as unknown as NodeListOf<HTMLDetailsElement>;
    expect(menuToClose({ activeElement: inMenu, body, querySelectorAll: () => all } as never)).toBe(menu);
    expect(menuToClose({ activeElement: outside, body, querySelectorAll: () => all } as never)).toBeNull();
  });
  it("with focus nowhere (a tap opened it), shuts the last one open", () => {
    const a = { open: true }, b = { open: true };
    const all = { length: 2, 0: a, 1: b } as unknown as NodeListOf<HTMLDetailsElement>;
    expect(menuToClose({ activeElement: body, body, querySelectorAll: () => all } as never)).toBe(b);
    expect(menuToClose({ activeElement: body, body, querySelectorAll: () => ({ length: 0 }) } as never)).toBeNull();
  });
});
