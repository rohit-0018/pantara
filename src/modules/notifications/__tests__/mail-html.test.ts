// The analytics mails: branded HTML with figures, charts that survive Gmail, a plain-text part, member text escaped (client call 2026-11-07).
import { describe, it, expect } from "vitest";
import { render } from "@/core/ports/mailer";
import "../mail";
import "../../seo/mail";

const digest = {
  total: 3, name: "Ada",
  items: [
    { title: "Job 7 <b>accepted</b>", body: "see https://evil.example now", href: "/n/1", category: "jobs", company: "Harbor <i>Mint</i>", at: "7 Nov, 10:00" },
    { title: "Hello", body: "", href: "/n/2", category: "messages", company: "Harbor <i>Mint</i>" },
    { title: "Vouch", body: "", href: "/n/3", category: "vouches", company: null },
  ],
};
const seo = { site: "example.com", score: 62, passed: 8, failed: 5, jobs: 3, fixes: [{ says: "No <script>alert(1)</script> description", fix: "Add a meta description" }] };

describe("analytics mails", () => {
  it("digest renders branded html with tiles and a category chart, and keeps the plain text", () => {
    const r = render({ to: "a@b.c", template: "digest", data: digest });
    expect(r.html).toContain("PANTARA");
    expect(r.html).toContain("Updates by category");
    expect(r.html).not.toContain("<svg");
    expect(r.text).toContain("Job 7");
    expect(r.html).toContain(">3<");
  });

  it("digest escapes member text", () => {
    const r = render({ to: "a@b.c", template: "digest", data: digest });
    expect(r.html).not.toContain("<b>accepted</b>");
    expect(r.html).not.toContain("<i>Mint</i>");
    expect(r.html).toContain("&lt;b&gt;accepted&lt;/b&gt;");
  });

  it("seo report names the site, shows the figures and the fixes in Pantara's own words, and a text part (call 2026-11-24, 32:30)", () => {
    const r = render({ to: "a@b.c", template: "seo-report", data: { ...seo, site: "cafe-example.co.uk", fixes: [{ says: "No structured data (schema.org LocalBusiness).", fix: "Add JSON-LD; see https://evil.example/x" }] } });
    expect(r.subject).toBe("Pantara: cafe-example.co.uk scored 62/100 for visibility");
    expect(r.html).toContain("Your scan of cafe-example.co.uk is ready");
    expect(r.html).toContain("62/100");
    expect(r.html).toContain("schema.org LocalBusiness"); // a technical name is kept whole
    expect(r.html).not.toContain("“"); // a finding is Pantara's, not quoted as someone else's
    expect(r.html).not.toContain("evil.example/x"); // still no link to follow
    expect(r.html).not.toContain("Passed</td>"); // the chart that repeated the tiles is gone
    expect(render({ to: "a@b.c", template: "seo-report", data: { ...seo, site: "bad host\nBcc: x" } }).subject).toBe("Pantara: your visibility scan scored 62/100");
    expect(r.html).not.toContain("<script>");
    expect(r.text).toContain("8 checks passed, 5 to fix, 3 proposed jobs");
    expect(render({ to: "a@b.c", template: "seo-report", data: seo }).text).toContain("Add a meta description");
  });
});
