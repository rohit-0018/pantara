// Pins on the rail (client 2026-11-30: "pin or unpin from Everywhere you can get to; pinned ones stay in the left rail"): the cookie's words
// read back to what was pinned, the rail drawn from them, the deepest pinned tile lit, and the pin in the quick find's tiles.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: () => {}, refresh: () => {}, back: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
import { NAV, NO_PINS, readPins, writePins, togglePin, isPinned, railPlaces } from "../nav-places";
import { RailNav } from "../RailNav";
import { Stages } from "@/modules/search/ui/Stages";
import { PinsContext } from "@/modules/search/ui/PinToggle";

describe("the pins (client 2026-11-30)", () => {
  it("reads back what was written, drops what is not a place, and keeps each once", () => {
    const p = togglePin(togglePin(NO_PINS, "/capital"), "/market/saved");
    expect(p).toEqual({ on: ["/market/saved"], off: ["/capital"] });
    expect(writePins(p)).toBe("-/capital./market/saved");
    expect(readPins(writePins(p))).toEqual(p);
    expect(readPins("-/nowhere./ops./market/saved./market/saved.-/capital.-/capital")).toEqual(p); // unknown paths and doubles go
    expect(readPins(undefined)).toEqual(NO_PINS);
    expect(writePins(p)).toMatch(/^[a-z/.-]+$/); // a cookie value with nothing to escape
  });

  it("the ten start pinned; a page inside or an account door joins them at the foot, in the order pinned", () => {
    expect(NAV.every((n) => isPinned(NO_PINS, n.href))).toBe(true);
    expect(isPinned(NO_PINS, "/settings")).toBe(false);
    const p = togglePin(togglePin(togglePin(NO_PINS, "/settings"), "/market/saved"), "/wire");
    expect(railPlaces(p).map((x) => x.href)).toEqual([...NAV.map((n) => n.href).filter((h) => h !== "/wire"), "/settings", "/market/saved"]);
    expect(railPlaces(togglePin(p, "/settings")).map((x) => x.href)).not.toContain("/settings"); // pressed again, it comes off
    expect(togglePin(NO_PINS, "/ops")).toEqual(NO_PINS); // not a place the rail can hold
  });

  it("the rail lights the deepest tile the page is under: a pinned Saved for /market/saved, the Market without it", () => {
    path = "/market/saved";
    const lit = (html: string) => /href="([^"]+)"[^>]*aria-current="page"/.exec(html)?.[1];
    expect(lit(renderToStaticMarkup(<RailNav places={railPlaces(togglePin(NO_PINS, "/market/saved"))} />))).toBe("/market/saved");
    expect(lit(renderToStaticMarkup(<RailNav places={railPlaces(NO_PINS)} />))).toBe("/market");
    path = "/";
  });

  it("each place in the quick find carries its pin, pressed for the ten; outside the quick find there is none", () => {
    const toggle = () => {};
    const html = renderToStaticMarkup(<PinsContext.Provider value={{ pins: NO_PINS, toggle }}><Stages q="" locked={{}} onOpen={() => {}} /></PinsContext.Provider>);
    expect(html).toContain('aria-label="Unpin Market from the rail"');
    expect(html).toContain('aria-label="Pin Settings to the rail"');
    expect(html.match(/class="pin-toggle /g)!.length).toBeGreaterThanOrEqual(NAV.length);
    expect(renderToStaticMarkup(<Stages q="" locked={{}} onOpen={() => {}} />)).not.toContain("pin-toggle");
  });
});
