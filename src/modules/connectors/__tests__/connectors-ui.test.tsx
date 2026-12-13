// The Connectors menu, a row in Settings and the Allow card, as the member reads them (client 2026-12-12: connectors as in Claude).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/connectors", () => ({ setConnectorPrefsAction: async () => ({ ok: true }), allowConnectorReadAction: async () => ({ ok: true }) }));
import { ConnectorsMenu, AppRow } from "../ui/ConnectorsMenu";
import { AllowCard } from "../ui/AllowCard";
import type { AppView } from "../apps";

const app = (over: Partial<AppView>): AppView => ({ app: "telegram", name: "Telegram", state: "on", account: "Ana", says: "Connected as Ana.", prefs: { enabled: true, reads: "auto" }, connect: null, ...over });

describe("the connectors' screens", () => {
  it("the menu counts the apps on; a row offers Connect when not connected, and the two switches when it is", () => {
    // @spec client 2026-12-12: "these connectors should work the same way as they work in Claude"
    expect(renderToStaticMarkup(<ConnectorsMenu apps={[]} />)).toBe("");
    expect(renderToStaticMarkup(<ConnectorsMenu apps={[app({}), app({ app: "gmail", name: "Gmail", state: "off", connect: "/api/connectors/google?to=%2Fstudio" })]} />)).toContain("Connectors · 1");
    const off = renderToStaticMarkup(<AppRow a={app({ app: "gmail", name: "Gmail", state: "off", connect: "/api/connectors/google?to=%2Fstudio" })} />);
    expect(off).toContain('href="/api/connectors/google?to=%2Fstudio"'); expect(off).not.toContain('role="switch"');
    const on = renderToStaticMarkup(<AppRow a={app({ prefs: { enabled: true, reads: "ask" } })} />);
    expect(on).toContain('aria-label="Use Telegram in chats"'); expect(on).toMatch(/aria-checked="true" aria-label="Ask before reading Telegram"/);
    expect(renderToStaticMarkup(<AppRow a={app({ prefs: { enabled: false, reads: "auto" } })} />)).not.toContain("Ask before reading");
  });

  it("the Allow card offers the three answers while it is the newest, and says what was chosen after", () => {
    const m = { type: "allow" as const, id: "a1", app: "telegram" as const };
    const live = renderToStaticMarkup(<AllowCard m={m} threadId="t1" live />);
    for (const b of ["Allow in this chat", "Always allow", "Don\u2019t allow"]) expect(live).toContain(b);
    expect(renderToStaticMarkup(<AllowCard m={{ ...m, allowed: true }} threadId="t1" live={false} />)).toContain("Allowed to read Telegram in this conversation.");
    expect(renderToStaticMarkup(<AllowCard m={m} threadId="t1" live={false} />)).toContain("Not answered.");
  });
});
