// The rules every act obeys (design/06 §core tests, GUIDELINES §2, §5).
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { z } from "zod";
import { defineAct, did, GUEST, forgetTermsCache } from "@/core/act";
import { db } from "@/core/db/client";
import { Refused } from "@/core/errors";
import { PUBLIC_ROUTES, isPublic, safePath } from "@/core/public-routes";
import { rules } from "@/core/authz";

/** Paths with forward slashes on every system: the rules below match "/acts/", "/core/" and "src/app/…", and on Windows the walk handed them
 *  backslashes, so every rule passed or failed for the separator alone (2026-11-23). */
const posix = (p: string) => p.split(sep).join("/");
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx)$/.test(p) && !/\.test\.ts$/.test(p) && !/\.d\.ts$/.test(p)) out.push(posix(p));
  }
  return out;
}
const SRC = posix(join(process.cwd(), "src"));

describe("act files", () => {
  const actFiles = walk(join(SRC, "modules")).filter((p) => /\/acts\//.test(p));

  it("exist", () => { expect(actFiles.length).toBeGreaterThan(0); });

  it("every act file calls may() unless every act in it is open to anybody", () => {
    // @spec §Security · U1
    for (const f of actFiles) {
      const src = readFileSync(f, "utf8");
      if (!src.includes("defineAct(")) continue; // helpers that live beside acts (ledger, webhook store) define none
      // per act: the text from one defineAct( to the next must call may() unless that act is open to anybody
      // a helper in the same file that calls may() authorises the acts that call it (takeJob, ownPlan, memberOf)
      const helpers = [...src.matchAll(/(?:async )?function (\w+)\(/g)].map((m) => m[1]!).filter((name) => { const i = src.indexOf(`function ${name}(`); const body = src.slice(i, src.indexOf("\n}", i)); return body.includes("may("); });
      const blocks = src.split(/(?=defineAct\()/).slice(1);
      for (const block of blocks) {
        const req = /requires:\s*"(none|session|verified|company|operator)"/.exec(block)?.[1];
        if (req === "none") continue;
        const name = /name:\s*"([^"]+)"/.exec(block)?.[1] ?? "?";
        const asks = block.includes("may(") || helpers.some((h) => block.includes(`${h}(`));
        expect(asks, `${f}: act ${name} never calls may() or a helper that does`).toBe(true);
      }
    }
  });

  it("no DML outside acts, core, module job handlers and event listeners, scripts, seeds and tests", () => {
    // GUIDELINES §2
    const dml = /\.(insertInto|updateTable|deleteFrom)\(/;
    for (const f of walk(SRC)) {
      if (/\/acts\//.test(f) || /\/core\//.test(f) || /__tests__/.test(f) || /\/modules\/[^/]+\/(jobs|events)\.ts$/.test(f)) continue;
      expect(dml.test(readFileSync(f, "utf8")), `${f} writes to the database outside an act`).toBe(false);
    }
  });

  it("a job is written in one place: writeJob in jobs/acts/post.ts, which the form, the Studio, the assistant and the scan all call", () => {
    // SPEC §The Studio U1; design/12-plan Week 2 day 4 (posting spy)
    const writers = walk(SRC).filter((f) => !/__tests__/.test(f) && /insertInto\("jobs"\)/.test(readFileSync(f, "utf8")));
    expect(writers.map((f) => f.slice(f.indexOf("src/")))).toEqual(["src/modules/jobs/acts/post.ts"]);
  });

  it("routes never query the database; they read through a module's queries", () => {
    // GUIDELINES §1
    for (const f of walk(join(SRC, "app")).concat(walk(join(SRC, "ui")))) {
      expect(/\.(selectFrom|insertInto|updateTable|deleteFrom)\(|\bdb\(\)/.test(readFileSync(f, "utf8")), `${f} queries the database directly`).toBe(false);
    }
  });

  it("every operator page checks the operator itself, not only through its layout (24 E-1)", () => {
    const pages = walk(join(SRC, "app", "(operator)")).filter((f) => /page\.tsx$/.test(f));
    expect(pages.length).toBeGreaterThan(0);
    for (const f of pages) expect(/await operatorOnly\(\)/.test(readFileSync(f, "utf8")), `${f} does not call operatorOnly()`).toBe(true);
  });

  it("process.env is read only in core/env.ts", () => {
    for (const f of walk(SRC)) {
      if (f.endsWith("core/env.ts") || f.endsWith("core/env-files.ts") || f.endsWith("src/instrumentation.ts")) continue;
      expect(/process\.env/.test(readFileSync(f, "utf8")), `${f} reads process.env`).toBe(false);
    }
  });

  it("operator addresses are never linked from member surfaces", () => {
    // @spec §Administration · 8, U6
    for (const f of walk(SRC)) {
      if (/\/\(operator\)\//.test(f) || /\/core\//.test(f) || /\/acts\//.test(f)) continue;
      expect(/href=["'`{]*\/ops/.test(readFileSync(f, "utf8")), `${f} links to /ops`).toBe(false);
    }
  });

  it("every module's events.ts and jobs.ts is registered in src/registry/jobs.ts", () => {
    // a listener that is not imported never runs; the week-2 journey found money's hold listener missing from the request path
    const registry = readFileSync(join(SRC, "registry", "jobs.ts"), "utf8");
    for (const f of walk(join(SRC, "modules")).filter((p) => /\/modules\/[^/]+\/(jobs|events)\.ts$/.test(p))) {
      const m = /modules\/([^/]+)\/(jobs|events)\.ts$/.exec(f)!;
      const imported = registry.includes(`@/modules/${m[1]}/${m[2]}`) || (m[2] === "events" && registry.includes(`@/modules/${m[1]}/jobs`) && readFileSync(join(SRC, "modules", m[1]!, "jobs.ts"), "utf8").includes("./events"));
      expect(imported, `${f} is not registered`).toBe(true);
    }
    // a template registered only by an act is missing in the worker, which is where queued mail is rendered
    for (const f of walk(join(SRC, "modules")).filter((p) => /\/modules\/[^/]+\/mail\.ts$/.test(p))) {
      const m = /modules\/([^/]+)\/mail\.ts$/.exec(f)!;
      expect(registry.includes(`@/modules/${m[1]}/mail`), `${f} is not registered`).toBe(true);
    }
    expect(readFileSync(join(SRC, "instrumentation.ts"), "utf8")).toContain("@/registry/jobs");
    for (const f of walk(join(SRC, "app", "_actions"))) expect(readFileSync(f, "utf8").includes('import "@/registry/jobs"'), `${f} does not import the registry`).toBe(true);
  });

  it("every notification href points at a route that exists", () => {
    // @spec §Notifications · 6, U5
    const routes = walk(join(SRC, "app")).filter((f) => /\/(page|route)\.tsx?$/.test(f)).map((f) => f.replace(SRC + "/app", "").replace(/\/\([a-z-]+\)/g, "") /* every route group, (list) too */.replace(/\/(page|route)\.tsx?$/, "") || "/");
    const matches = (href: string) => {
      const path = href.replace(/[?#].*$/, "");
      return routes.some((r) => { const re = new RegExp("^" + r.replace(/\[[^\]]+\]/g, "[^/]+").replace(/\//g, "\\/") + "$"); return re.test(path); });
    };
    const hrefs = new Set<string>();
    for (const f of [...walk(join(SRC, "modules")), ...walk(join(SRC, "core"))]) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/href: `([^`]+)`|href: "([^"]+)"/g)) hrefs.add((m[1] ?? m[2])!.replace(/\$\{[^}]+\}/g, "x"));
    }
    expect(hrefs.size).toBeGreaterThan(10);
    // an address outside Pantara (a contact's mailto:, tel: or profile link, design/42) is no route of ours
    for (const h of [...hrefs].filter((x) => !/^[a-z][a-z0-9+.-]*:/i.test(x))) expect(matches(h), `${h} resolves to no route`).toBe(true);
    // the links in mail templates too: the member invitation pointed at /invite/<token> with no such page until 2026-10-14
    for (const f of walk(join(SRC, "modules")).filter((p) => /\/mail\.ts$/.test(p))) {
      for (const m of readFileSync(f, "utf8").matchAll(/\$\{base\(\)\}(\/[A-Za-z0-9/_${}.-]*)/g)) {
        const path = m[1]!.replace(/\$\{[^}]+\}/g, "x").replace(/[.]$/, "");
        expect(matches(path), `${f}: ${path} resolves to no route`).toBe(true);
      }
    }
  });

  it("nothing in src imports legacy", () => {
    for (const f of walk(SRC)) expect(/from\s+["'][^"']*legacy\//.test(readFileSync(f, "utf8")), `${f} imports legacy`).toBe(false);
  });
});

describe("defineAct", () => {
  it("rolls the transaction back when the act throws, writes a fault, and returns a quotable code", async () => {
    const boom = defineAct({
      name: "test.boom", input: z.object({}), requires: "none",
      async run({ tx }) {
        await tx.insertInto("settings_kv").values({ scope: "t", key: "boom", value: JSON.stringify(1) }).execute();
        throw new Error("kaboom");
      },
    });
    const out = await boom({}, { actor: null });
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.code).toMatch(/^PT-[A-Z2-9]{6}$/);
    expect(await db().selectFrom("settings_kv").selectAll().where("key", "=", "boom").executeTakeFirst()).toBeUndefined();
    const fault = await db().selectFrom("faults").select(["message", "stack"]).where("route", "=", "act:test.boom").executeTakeFirstOrThrow();
    expect(fault.message).toBe("kaboom");
    if (!out.ok) expect(out.says).not.toContain("kaboom");
  });

  it("a Refused becomes a refusal, not a fault, and nothing is written", async () => {
    const act = defineAct({
      name: "test.refuse", input: z.object({ n: z.number().max(3) }), requires: "none",
      async run({ tx }) {
        await tx.insertInto("settings_kv").values({ scope: "t", key: "refuse", value: JSON.stringify(1) }).execute();
        throw new Refused("No.", "nope");
      },
    });
    const out = await act({ n: 1 }, { actor: null });
    expect(out).toMatchObject({ ok: false, code: "nope", says: "No." });
    expect(await db().selectFrom("settings_kv").selectAll().where("key", "=", "refuse").executeTakeFirst()).toBeUndefined();
    const bad = await act({ n: 9 }, { actor: null });
    expect(bad.ok).toBe(false); if (!bad.ok) expect(bad.code).toBe("input");
  });

  it("writes the event inside the transaction and replays on the same opId", async () => {
    let runs = 0;
    const act = defineAct({
      name: "test.once", input: z.object({}), requires: "session",
      async run({ emit, actor }) {
        runs++;
        await emit({ name: "test.ran", subjectType: "person", subjectId: actor.personId });
        return did("ran", { shows: { runs } });
      },
    });
    const actor = { ...GUEST, personId: "00000000-0000-7000-8000-000000000001", sessionId: "s", verified: true };
    const op = "00000000-0000-7000-8000-00000000abcd";
    const a = await act({}, { actor, opId: op });
    const b = await act({}, { actor, opId: op });
    expect(runs).toBe(1);
    expect(a).toEqual(b);
  });

  it("a material change to the terms blocks acting, not reading, until the new version is accepted", async () => {
    // @spec §Terms and consent · 3, U2
    const act = defineAct({ name: "test.terms", input: z.object({}), requires: "verified", async run() { return did("ok"); } });
    const vid = "00000000-0000-7000-8000-00000000c0de";
    await db().insertInto("terms_versions").values({ id: vid, kind: "terms", version: "9.0-test", body_md: "Material change.", material: true, published_at: new Date() }).execute();
    forgetTermsCache();
    try {
      const stale = { ...GUEST, personId: "p", sessionId: "s", verified: true, termsAcceptedVersionId: "00000000-0000-7000-8000-000000000a1d" };
      const out = await act({}, { actor: stale });
      expect(out.ok).toBe(false); if (!out.ok) { expect(out.code).toBe("terms"); expect(out.href).toBe("/promises"); }
      expect((await act({}, { actor: { ...stale, termsAcceptedVersionId: vid } })).ok).toBe(true);
      // a later wording-only version does not un-accept the material one, and accepting the later one counts for the earlier
      const later = "00000000-0000-7000-8000-00000000c0df";
      await db().insertInto("terms_versions").values({ id: later, kind: "terms", version: "9.1-test", body_md: "Typo fixed.", material: false, published_at: new Date(Date.now() + 1000) }).execute();
      forgetTermsCache();
      expect((await act({}, { actor: { ...stale, termsAcceptedVersionId: vid } })).ok).toBe(true);
      expect((await act({}, { actor: { ...stale, termsAcceptedVersionId: later } })).ok).toBe(true);
      expect((await act({}, { actor: stale })).ok).toBe(false);
      await db().deleteFrom("terms_versions").where("id", "=", later).execute();
      const readOnly = defineAct({ name: "test.terms-session", input: z.object({}), requires: "session", async run() { return did("ok"); } });
      expect((await readOnly({}, { actor: stale })).ok).toBe(true); // accepting the new terms is itself a session act; it must not be blocked
    } finally {
      await db().deleteFrom("terms_versions").where("id", "=", vid).execute();
      forgetTermsCache();
    }
  });

  it("requires: verified refuses an unverified actor with the /verify link", async () => {
    const act = defineAct({ name: "test.verified", input: z.object({}), requires: "verified", async run() { return did("ok"); } });
    const out = await act({}, { actor: { ...GUEST, personId: "p", sessionId: "s", verified: false } });
    expect(out.ok).toBe(false); if (!out.ok) { expect(out.code).toBe("unverified"); expect(out.href).toBe("/verify"); expect(out.says).toContain("before acting (verified waits for it)"); } // the refusal names the act (SPEC §Security · 1)
  });
});

describe("public routes", () => {
  it("is the one list and gates by prefix", () => {
    // @spec §Security · U2
    expect(PUBLIC_ROUTES.length).toBeGreaterThan(5);
    expect(isPublic("/welcome")).toBe(true);
    expect(isPublic("/record/kestrel")).toBe(true);
    expect(isPublic("/settings")).toBe(false);
    expect(isPublic("/ops/faults")).toBe(false);
    expect(isPublic("/welcomex")).toBe(false);
    // the root is public (Home sends a stranger to /welcome), but only the root (walkthrough B13)
    expect(isPublic("/")).toBe(true);
    expect(isPublic("/inbox")).toBe(false);
    // a job's page reads signed out like the market it belongs to; posting and editing stay gated
    expect(isPublic("/jobs/J-CPAAAAQ")).toBe(true);
    expect(isPublic("/jobs/new")).toBe(false);
    expect(isPublic("/jobs/J-CPAAAAQ/edit")).toBe(false);
  });

  it("a return path is a path on this site or the fallback", () => {
    // @spec §Security · 2; §Signed out · 7
    expect(safePath("/market?field=PR")).toBe("/market?field=PR");
    for (const bad of ["//evil.example", "https://evil.example", "javascript:alert(1)", "/\\evil.example", "/x\r\nSet-Cookie: a=b", "", undefined, null]) expect(safePath(bad)).toBe("/");
  });
});

describe("authz", () => {
  it("every rule returns true or a sentence", () => {
    const actor = { ...GUEST, personId: "p", sessionId: "s", companyId: "c", role: "viewer" as const };
    for (const [name, rule] of Object.entries(rules)) {
      const v = (rule as (x: unknown) => true | string)({ actor, subject: { personId: "x", role: "viewer", to: "viewer" } });
      expect(v === true || (typeof v === "string" && v.length > 3), name).toBe(true);
    }
  });
});

describe("notifications", () => {
  it("every notice links to the thing itself, never a bare section page", () => {
    // @spec §Notifications L486, L494 (gap P4-8): "/money" or "/help" leaves the reader to find the item
    const BARE = new Set(["/", "/work", "/money", "/inbox", "/inbox/requests", "/help", "/record", "/settings", "/jobs", "/societies", "/network", "/feed", "/notifications"]);
    const call = /\b(?:notify|notifyCompany|tellCompany|tell)\([^(){};]*\{(?:(?!\);)[\s\S]){0,1200}?href:\s*"([^"]+)"/g;
    const found: string[] = [];
    for (const f of walk(SRC)) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(call)) if (BARE.has(m[1]!)) found.push(`${f.slice(SRC.length)}: ${m[1]}`);
    }
    expect(found).toEqual([]);
  });
});
