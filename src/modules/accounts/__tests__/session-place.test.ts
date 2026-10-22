import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { actorForToken, openSession, revokeSession, revokeAllSessions } from "@/core/session";
import { setSessionPlace, clearSessionPlace, coarse } from "../acts/sessions";
import { sessionsFor } from "../queries";
import { makePerson } from "../../../../tests/setup/helpers";

const device = { ua: "test", ip: null, country: null };
const signIn = async (personId: string) => { const s = await tx((t) => openSession(t, personId, null, device)); return { ...s, actor: (await actorForToken(s.token))! }; };

describe("a device's own place on Sessions and devices (0052)", () => {
  it("keeps only the session it is sent from, to two decimals, and the person can forget it", async () => {
    const me = await makePerson();
    const here = await signIn(me.id); const there = await signIn(me.id);
    expect((await setSessionPlace({ lat: 51.507351, lon: -0.127758, accuracy: 18.4 }, { actor: here.actor })).ok).toBe(true);
    const rows = await sessionsFor(me.id, here.sessionId);
    const mine = rows.find((r) => r.id === here.sessionId)!; const other = rows.find((r) => r.id === there.sessionId)!;
    expect([Number(mine.place_lat), Number(mine.place_lon), mine.place_accuracy_m]).toEqual([51.51, -0.13, 18]);
    expect(other.place_lat).toBeNull(); // another device's place is never written from this one
    expect(await setSessionPlace({ lat: 91, lon: 0 }, { actor: here.actor })).toMatchObject({ ok: false });
    // somebody else cannot forget it for you
    const stranger = await signIn((await makePerson()).id);
    expect(await clearSessionPlace({ sessionId: here.sessionId }, { actor: stranger.actor })).toMatchObject({ ok: false });
    expect((await clearSessionPlace({ sessionId: here.sessionId }, { actor: there.actor })).ok).toBe(true);
    const after = await db().selectFrom("sessions").select(["place_lat", "place_lon", "place_at"]).where("id", "=", here.sessionId).executeTakeFirstOrThrow();
    expect(after).toEqual({ place_lat: null, place_lon: null, place_at: null });
    expect([coarse(-33.86785), coarse(151.20732)]).toEqual([-33.87, 151.21]);
  });

  it("ending a session ends its place too, one session or all of them", async () => {
    const me = await makePerson();
    const a = await signIn(me.id); const b = await signIn(me.id);
    for (const s of [a, b]) expect((await setSessionPlace({ lat: 48.8566, lon: 2.3522 }, { actor: s.actor })).ok).toBe(true);
    await tx((t) => revokeSession(t, a.sessionId, "signed-out"));
    await tx((t) => revokeAllSessions(t, me.id, "ended"));
    const rows = await db().selectFrom("sessions").select(["place_lat", "place_lon", "place_accuracy_m", "place_at"]).where("person_id", "=", me.id).execute();
    expect(rows).toEqual([a, b].map(() => ({ place_lat: null, place_lon: null, place_accuracy_m: null, place_at: null })));
  });
});
