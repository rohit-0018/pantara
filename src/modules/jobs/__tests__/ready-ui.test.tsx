// @spec Checklist 53 · the "Ready to work" panel: brief, draft, access, done list and measures, price and deadline, and the confirmed terms
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/jobs", () => ({ setAccessAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/project-page", () => ({ addNoteAction: async () => ({ ok: true }) }));

import { ReadyToWork } from "../ui/job/ReadyToWork";
import { judge, type ReadyFacts } from "@/core/readiness";
import type { ReadyPanel } from "../ready-queries";

const facts = (o: Partial<ReadyFacts> = {}): ReadyFacts => ({
  brief: { business: "Kiln Cafe", about: ["A cafe in Leeds"], tone: ["Warm and plain"], keep: ["Never say artisanal"] },
  draft: { possible: true, state: "done", workId: "w1", planId: "p1", title: "Menu copy", excerpt: "Sourdough, every morning.", kind: "copy" },
  access: { lines: [{ what: "Your Google Business Profile", connector: "google", given: false }], set: true, live: { google: true, x: false } },
  criteria: 1, price: 50000n, currency: "GBP", hold: "on_accept", held: "held", deadline: new Date("2027-02-01T12:00:00Z"), ...o,
});
const panel = (side: "owner" | "worker", f = facts()): ReadyPanel => ({
  jobId: "00000000-0000-7000-8000-000000000001", side, facts: f, readiness: judge(f, "start", { outside: "allowed" }),
  terms: { id: "t", kind: "post", jobId: "j", ruleId: null, viaId: null, byPersonId: "p", byName: "Ana", terms: { title: "Menu", deliverables: "", criteria: [], measures: [], price: "50000", currency: "GBP", deadline: null }, version: "abcdef0123456789", at: new Date("2027-01-02T10:00:00Z") },
  criteria: ["Five dishes written"], measures: ["Orders up by a tenth"], projectCode: "P-1",
  access: f.access.lines.map((l) => ({ ...l, live: l.connector === "google" && f.access.live.google })), draftHref: "/jobs/J-1/draft",
});
const gate = { ok: true as const };

describe("Ready to work", () => {
  it("the worker gets everything in one place: the brief, the draft to download, access, done, measures, price, deadline and the terms", () => {
    const html = renderToStaticMarkup(<ReadyToWork p={panel("worker")} gate={gate} tz="UTC" />);
    for (const w of ["Ready to work", "Everything you need for this job, in one place.", "What Kiln Cafe does", "A cafe in Leeds", "How it sounds", "Never say artisanal",
      "Menu copy", "Sourdough, every morning.", "Download the draft", "/jobs/J-1/draft", "Your Google Business Profile · through Pantara&#x27;s connection",
      "Five dishes written", "How success is measured", "Orders up by a tenth", "£500, held by Pantara.", "By 1 Feb 2027.",
      "Ana confirmed these terms on", "(version abcdef01). Any dispute is judged on what is written here."]) expect(html, w).toContain(w);
    expect(html).not.toContain("Save access");
  });
  it("the owner sees what is missing and fixes it in place", () => {
    const f = facts({ brief: { business: "Kiln Cafe", about: [], tone: [], keep: [] }, deadline: null });
    const html = renderToStaticMarkup(<ReadyToWork p={panel("owner", f)} gate={gate} tz="UTC" />);
    for (const w of ["Not ready yet: 2 things hold it with you until it is fixed.", "Add to memory", "What your business does", "How it sounds", "Save access", "connected on Pantara",
      "Set the date it is due.", "You confirmed these terms on", "/projects/P-1#memory"]) expect(html, w).toContain(w);
  });
});
