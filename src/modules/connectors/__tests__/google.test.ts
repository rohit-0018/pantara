// The Google connection: connect and disconnect, sealed tokens, refresh and reconnect, the person's alone.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { decrypt } from "@/core/secret";
import { googleAccess } from "@/core/google-access";
import { GOOGLE_SCOPES } from "@/core/ports/google";
import { safePath } from "@/core/public-routes";
import { seal } from "@/core/login-flow";
import { connectGoogle, disconnectGoogle, sealGrant } from "../acts/google";
import { googleConnectionOf } from "../queries";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant, connected, row, stranger } from "./google-fixture";

withFakeGoogle();

describe("connectors.connectGoogle / disconnectGoogle", () => {
  it("stores the person's connection with both tokens sealed, never in plain", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p, actor } = await connected();
    const r = (await row(p.id))!;
    expect(r.access_enc).not.toContain("fake-access");
    expect(decrypt(r.access_enc)).toBe("fake-access-0");
    expect(decrypt(r.refresh_enc!)).toBe("fake-refresh");
    expect(r.state).toBe("live");
    expect(await googleConnectionOf(actor)).toMatchObject({ email: "owner@example.test", state: "live" });
    const ev = await db().selectFrom("events").select("name").where("subject_id", "=", p.id).where("name", "=", "google.connected").executeTakeFirst();
    expect(ev).toBeDefined();
  });

  it("refuses a grant that was not sealed by Pantara, one that ran out, and one missing a permission", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await connectGoogle({ grant: "x".repeat(40) }, { actor })).toMatchObject({ ok: false, code: "bad-ticket" });
    const stale = seal("google-grant", { ...grant(), expiresAt: Date.now() }, 1000, Date.now() - 60_000);
    expect(await connectGoogle({ grant: stale }, { actor })).toMatchObject({ ok: false, code: "bad-ticket" });
    expect(await connectGoogle({ grant: sealGrant(grant({ scopes: ["openid", "email", GOOGLE_SCOPES[2]!] })) }, { actor })).toMatchObject({ ok: false, code: "scopes" });
    expect(await row(p.id)).toBeUndefined();
  });

  it("connecting again keeps the refresh token only for the same Google account", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p, actor } = await connected();
    expect((await connectGoogle({ grant: sealGrant(grant({ refresh: null })) }, { actor })).ok).toBe(true);
    expect(decrypt((await row(p.id))!.refresh_enc!)).toBe("fake-refresh");
    expect((await connectGoogle({ grant: sealGrant(grant({ email: "other@example.test", subject: "g-sub-2", refresh: null })) }, { actor })).ok).toBe(true);
    const r = (await row(p.id))!;
    expect(r.email).toBe("other@example.test");
    expect(r.refresh_enc).toBeNull(); // another account's refresh token never rides along
    expect(await db().selectFrom("google_connections").select("id").where("person_id", "=", p.id).execute()).toHaveLength(1);
  });

  it("disconnect deletes the row and revokes the token; a second disconnect is refused", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p, actor } = await connected();
    expect((await disconnectGoogle({}, { actor })).ok).toBe(true);
    expect(await row(p.id)).toBeUndefined();
    await new Promise((r) => setTimeout(r, 0));
    expect(google.fake.revoked).toEqual(["fake-refresh"]);
    expect(await disconnectGoogle({}, { actor })).toMatchObject({ ok: false, code: "not-connected" });
  });

  it("a member never sees another member's connection", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    await connected();
    expect(await googleConnectionOf(await stranger())).toBeNull();
  });

  it("a return address with a tab or a control character is not followed", () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    expect(safePath("/\t/evil.example", "/studio")).toBe("/studio");
    expect(safePath("/studio?c=1", "/")).toBe("/studio?c=1");
  });
});

describe("token refresh and reconnect", () => {
  it("a token still good is used as it is; one run out is refreshed and stored sealed", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p } = await connected();
    expect(await googleAccess(p.id)).toEqual({ ok: true, token: "fake-access-0", email: "owner@example.test" });
    expect(google.fake.refreshes).toBe(0);
    await db().updateTable("google_connections").set({ expires_at: new Date(Date.now() - 1000) }).where("person_id", "=", p.id).execute();
    expect(await googleAccess(p.id)).toMatchObject({ ok: true, token: "fake-access-1" });
    expect(google.fake.refreshes).toBe(1);
    const r = (await row(p.id))!;
    expect(decrypt(r.access_enc)).toBe("fake-access-1");
    expect(+r.expires_at).toBeGreaterThan(Date.now());
  });

  it("two turns at once refresh once: the row lock makes the second read the first one's token", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p } = await connected({ expiresAt: new Date(Date.now() - 1000) });
    const [a, b] = await Promise.all([googleAccess(p.id), googleAccess(p.id)]);
    expect(a).toMatchObject({ ok: true, token: "fake-access-1" });
    expect(b).toMatchObject({ ok: true, token: "fake-access-1" });
    expect(google.fake.refreshes).toBe(1);
  });

  it("a refused refresh (Testing mode's seven days) marks the connection to reconnect, said in words", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { p, actor } = await connected({ expiresAt: new Date(Date.now() - 1000) });
    google.fake.lost = true;
    expect(await googleAccess(p.id)).toEqual({ ok: false, why: "reconnect" });
    expect(await googleConnectionOf(actor)).toMatchObject({ state: "reconnect" });
    google.fake.lost = false; // a new consent puts it back
    expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
    expect(await googleConnectionOf(actor)).toMatchObject({ state: "live" });
  });
});

describe("send first, read later (client checklist 2026-12-14)", () => {
  it("asks Google only to send mail until the host switches reading on, and connects with sending alone", async () => {
    // @spec client checklist 2026-12-14 · Google: start with sending emails only, and add reading the inbox later
    const { googleScopes, GMAIL_READ_SCOPE, GMAIL_SEND_SCOPE } = await import("@/core/ports/google");
    const { connectorSpecs } = await import("../tools");
    expect(googleScopes()).not.toContain(GMAIL_READ_SCOPE);
    expect(googleScopes()).toContain(GMAIL_SEND_SCOPE);
    const p = await makePerson(); const actor = await actorFor(p.id);
    const sendOnly = GOOGLE_SCOPES.filter((s) => s !== GMAIL_READ_SCOPE);
    expect(await connectGoogle({ grant: sealGrant(grant({ scopes: sendOnly })) }, { actor })).toMatchObject({ ok: true });
    expect(await googleConnectionOf(actor)).toMatchObject({ reads: false, drive: true });
    const names = (await connectorSpecs(actor)).map((s) => s.name);
    expect(names).toContain("gmail_send");
    expect(names).not.toContain("gmail_search");
    expect(names).not.toContain("gmail_read");
    // a grant that also gave reading (the host switched it on) offers the reading tools
    const q = await makePerson(); const qa = await actorFor(q.id);
    await connectGoogle({ grant: sealGrant(grant({ scopes: GOOGLE_SCOPES, subject: "g-sub-2", email: "two@example.test" })) }, { actor: qa });
    expect((await connectorSpecs(qa)).map((s) => s.name)).toContain("gmail_search");
  });
});
