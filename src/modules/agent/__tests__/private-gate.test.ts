// A turn that read the member's mail or a Doc reaches no web, code or files after it (security review 2026-12-05).
import { describe, expect, it } from "vitest";
import { privateGate } from "../loop";

const GENERAL = new Set(["web_fetch", "run_code", "files_read"]);
describe("the private-data gate", () => {
  it("after a mail read: no general tool and no Drive tool", () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    expect(privateGate("web_fetch", ["gmail_read"], GENERAL)).toBe(true);
    expect(privateGate("drive_save", ["gmail_search"], GENERAL)).toBe(true);
  });
  it("after a Doc read: no general tool, but the Doc can still be edited", () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    expect(privateGate("web_fetch", ["drive_edit_doc"], GENERAL)).toBe(true);
    expect(privateGate("run_code", ["drive_edit_doc"], GENERAL)).toBe(true);
    expect(privateGate("drive_edit_doc", ["drive_edit_doc"], GENERAL)).toBe(false);
  });
  it("lets everything through before any private read", () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    expect(privateGate("web_fetch", ["drive_save"], GENERAL)).toBe(false);
    expect(privateGate("gmail_read", [], GENERAL)).toBe(false);
  });
});
