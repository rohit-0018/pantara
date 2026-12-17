// The agent's policy (design/29 §Tiers): every act is tiered or never reachable, and the rules a tier must keep hold for the whole set.
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { TIERS, isNever } from "@/modules/agent/tiers";
import { ACT_TOOLS } from "@/modules/agent/catalogue";

// matched with forward slashes, so the walk finds the acts on Windows too (2026-11-23)
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) { const p = join(dir, e); if (statSync(p).isDirectory()) walk(p, out); else if (/\/acts\/.*\.ts$/.test(p.split(sep).join("/")) && !/\.test\.ts$/.test(p)) out.push(p); }
  return out;
}
const acts = walk(join(process.cwd(), "src", "modules")).flatMap((f) => readFileSync(f, "utf8").split(/(?=defineAct\()/).slice(1)
  .map((b) => ({ name: /name:\s*"([^"]+)"/.exec(b)![1]!, requires: /requires:\s*"(\w+)"/.exec(b)?.[1] ?? "?", file: f })));

describe("the agent's tiers", () => {
  it("name every act, and only acts", () => {
    const names = new Set(acts.map((a) => a.name));
    expect(acts.length).toBeGreaterThan(150);
    for (const a of acts) expect(TIERS[a.name], `${a.name} (${a.file}) has no tier in modules/agent/tiers.ts`).toBeDefined();
    for (const k of Object.keys(TIERS)) expect(names.has(k), `tiers.ts names ${k}, which is not an act`).toBe(true);
  });
  it("keep every operator act, sign-in, credential, bank detail, payment and file out of reach", () => {
    for (const a of acts) {
      const t = TIERS[a.name];
      if (a.requires === "operator" || (a.requires === "none" && a.name !== "support.openTicket")) // a ticket may be opened signed out, and by the agent expect(isNever(t), `${a.name} (${a.requires}) must be never`).toBe(true);
      if (/password|2fa|signIn|Recovery|Email|Login|Destination|subscribe|upload|verification\.|acceptTerms|Consent|switchCompany/i.test(a.name) && a.name !== "money.removePayoutDestination") expect(isNever(t), `${a.name} must be never`).toBe(true);
    }
  });
  it("make money a money step, and every delete, removal of a member and hand-over", () => {
    for (const a of acts) {
      const t = TIERS[a.name];
      if (isNever(t)) continue;
      if (a.name.startsWith("money.")) expect(t, a.name).toBe("money");
      if (/delete|removeMember|transfer|leave|jobs\.confirm$|dispute|jobs\.withdraw$|handBack|takeBack|jobs\.accept|decideCounterOffer|revoke|removeDocument|removeImage/.test(a.name)) expect(t, a.name).toBe("money");
    }
  });
  it("give a draft only to acts that change nothing another company sees", () => {
    const drafts = Object.entries(TIERS).filter(([, t]) => t === "draft").map(([n]) => n).sort();
    expect(drafts).toEqual(["accounts.answerLife", "accounts.draftLife", "accounts.draftWorkCard", "accounts.saveSocialCard", "connectors.editDoc", "connectors.saveToDrive", "crm.add", "crm.addHandle", "crm.addTopic", "crm.edit", "crm.import", "crm.log", "crm.mark", "crm.removeTopic", "crm.unwatch", "crm.watch", "directory.shortlist", "directory.unshortlist", "jobs.look", "jobs.saveDraft", "jobs.saveJob", "jobs.saveSearch", "jobs.saveTemplate", "jobs.unsaveJob", "messages.archive", "messages.mute", "messages.read", "network.scan", "notifications.read", "notifications.readAll", "prices.saveView", "projects.lookBrick", "projects.proposeVentureBrief", "studio.addBrick", "studio.editRows", "studio.fitBudget", "studio.makePiece", "studio.markYours", "studio.planFromDeals", "studio.saveAsTemplate", "studio.savePlan", "studio.setBy", "studio.setEconomics", "studio.setRoute", "studio.tailorPlan", "synergy.markLink"]);
  });
  it("the catalogue's tools take their tier from tiers.ts and are never a never", () => {
    for (const t of ACT_TOOLS) { expect(TIERS[t.act.actName], t.name).toBe(t.tier); expect(isNever(TIERS[t.act.actName])).toBe(false); }
  });
});
