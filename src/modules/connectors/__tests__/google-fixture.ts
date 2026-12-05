// The fake Google and a connected person, shared by the connector tests.
import { beforeEach, afterAll, expect } from "vitest";
import { db } from "@/core/db/client";
import { FakeGoogle, setGooglePort, GOOGLE_SCOPES, type GoogleGrant } from "@/core/ports/google";
import { connectGoogle, sealGrant } from "../acts/google";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

export const google: { fake: FakeGoogle } = { fake: new FakeGoogle() };
export function withFakeGoogle() {
  beforeEach(() => { google.fake = new FakeGoogle(); setGooglePort(google.fake); });
  afterAll(() => setGooglePort(null));
}
export const grant = (over: Partial<GoogleGrant> = {}): GoogleGrant => ({ access: "fake-access-0", refresh: "fake-refresh", expiresAt: new Date(Date.now() + 3600_000), scopes: GOOGLE_SCOPES, subject: "g-sub-1", email: "owner@example.test", ...over });
export async function connected(over: Partial<GoogleGrant> = {}) {
  const p = await makePerson();
  const actor = await actorFor(p.id);
  const out = await connectGoogle({ grant: sealGrant(grant(over)) }, { actor });
  expect(out.ok).toBe(true);
  return { p, actor };
}
export const row = (personId: string) => db().selectFrom("google_connections").selectAll().where("person_id", "=", personId).executeTakeFirst();
export const stranger = async () => actorFor((await makePerson()).id);
