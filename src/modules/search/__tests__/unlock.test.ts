import { describe, it, expect } from "vitest";
import { lockedPlaces, lockOf, nextStep, STEPS, type Steps } from "../unlock";

const none: Steps = { job: false, talk: false, moving: false, confirmed: false };

describe("places that open one after another", () => {
  it("a new company starts with what it needs to begin: the rest is locked, each place saying how it opens", () => {
    // @spec Navigation (client 2026-11-18: new members are overwhelmed; places unlock one after another)
    const locked = lockedPlaces(none);
    for (const open of ["/", "/market", "/directory", "/prices", "/jobs/new", "/premium", "/assistant", "/trust", "/settings", "/help"]) expect(locked[open], open).toBeUndefined();
    for (const shut of ["/work", "/studio", "/inbox", "/money", "/wire", "/record", "/societies"]) expect(locked[shut], shut).toMatch(/^Opens /);
    // only the navigation's places wait (Kirill's call 2026-11-26): the pages that left it carry no lock of their own
    for (const gone of ["/projects", "/network", "/race", "/seo", "/inbox/requests", "/societies/new"]) expect(locked[gone], gone).toBeUndefined();
  });

  it("opens as the company goes: a first job, money moving, a first confirmed job; a conversation opens the Inbox early", () => {
    const job = lockedPlaces({ ...none, job: true });
    for (const p of ["/work", "/studio", "/inbox"]) expect(job[p], p).toBeUndefined();
    expect(job["/money"]).toBeDefined();
    expect(lockedPlaces({ ...none, talk: true })["/inbox"]).toBeUndefined();
    expect(lockedPlaces({ ...none, talk: true })["/work"]).toBeDefined();
    const moving = lockedPlaces({ ...none, job: true, moving: true });
    expect(moving["/money"]).toBeUndefined();
    expect(moving["/record"]).toBeDefined();
    expect(lockedPlaces({ job: true, talk: false, moving: true, confirmed: true })).toEqual({});
  });

  it("never locks a place where something waits, nor anything for an operator, for 'Show everything', or with nothing read", () => {
    expect(lockedPlaces(none, { badges: { "/inbox": 2 } })["/inbox"]).toBeUndefined();
    expect(lockedPlaces(none, { badges: { "/inbox": 0 } })["/inbox"]).toBeDefined();
    expect(lockedPlaces(none, { operator: true })).toEqual({});
    expect(lockedPlaces(none, { showAll: true })).toEqual({});
    expect(lockedPlaces(null)).toEqual({});
  });

  it("a place's own pages carry its lock (a record is /record/<handle>), and an unrelated path that only starts alike does not", () => {
    const locked = lockedPlaces(none);
    expect(lockOf(locked, "/record/acme")).toMatch(/confirmed job/);
    expect(lockOf(locked, "/inbox/requests")).toMatch(/first message/);
    expect(lockOf(locked, "/workshop")).toBeNull();
    expect(lockOf(locked, "/market")).toBeNull();
  });

  it("the next step is the first one not done, and there is none once all three are", () => {
    expect(nextStep(none)?.need).toBe("job");
    expect(nextStep({ ...none, job: true })?.need).toBe("moving");
    expect(nextStep({ ...none, job: true, moving: true })?.need).toBe("confirmed");
    expect(nextStep({ ...none, job: true, moving: true, confirmed: true })).toBeNull();
    expect(nextStep(null)).toBeNull();
    // copy on screen: no em or en dashes (the house's copy rule)
    for (const s of STEPS) for (const t of [s.done, s.todo, s.opens]) expect(t).not.toMatch(/[–—]/);
    for (const why of Object.values(lockedPlaces(none))) expect(why).not.toMatch(/[–—]/);
  });
});
