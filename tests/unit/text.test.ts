import { describe, it, expect } from "vitest";
import { cleanText, skeleton, namesPantara, quoteForMail, oneLine, headline } from "@/core/text";
import { handleSkeleton, handleReserved } from "@/modules/companies/names";
import { isPrivate } from "@/modules/seo/analyse";
import { insecureLocal } from "@/core/session";

describe("the text every act takes in (25 I-3)", () => {
  it("drops bidi overrides, isolates, zero-width and control characters, caps combining marks, and is idempotent", () => {
    expect(cleanText("R25X ‮gnp.exe‬")).toBe("R25X gnp.exe"); // read as "exe.png" with the override in
    expect(cleanText("a⁦b⁩c​d‌e⁠f﻿g‎h\u0007i")).toBe("abcdefghi");
    expect(cleanText("Harbor​ Mint Labs")).toBe("Harbor Mint Labs");
    expect(cleanText("line one\r\nline two\tend")).toBe("line one\nline two\tend"); // newline and tab are text
    expect(cleanText("é")).toBe("é"); // NFC
    expect(cleanText("x" + "́".repeat(40))).toBe("x" + "́".repeat(3)); // a "Zalgo" stack is cut to three marks
    expect(cleanText("\u{1F469}‍\u{1F4BB} a‍b")).toBe("\u{1F469}‍\u{1F4BB} ab"); // a joiner stays inside an emoji, nowhere else
    const once = cleanText("‮q​" + "ö".repeat(3) + "́́́́");
    expect(cleanText(once)).toBe(once);
  });

  it("reads look-alike names as one: Greek and Cyrillic letters, zero-width spaces, case, spacing, digits for letters", () => {
    const real = skeleton("Harbor Mint Labs");
    for (const fake of ["Ηarbor Mint Labs", "Harbor​ Mint Labs", "harbor-mint labs", "HARBOR MlNT LABS", "Hаrbor Mint Lаbs", "Harbor M1nt Labs", "Haｒbor Mint Labs"]) expect(skeleton(fake)).toBe(real);
    expect(skeleton("Harbor Mint Studio")).not.toBe(real);
    expect(skeleton("— · —")).toBe("");
  });

  it("finds Pantara however it is spelt", () => {
    for (const s of ["Pantara Support", "PANTARA", "P a n t a r a", "Pаntara", "Pantаra Ops", "Pan​tara", "Pantará"]) expect(namesPantara(s)).toBe(true);
    for (const s of ["Kestrel Audits", "Pan Tar", "Antara Labs"]) expect(namesPantara(s)).toBe(false);
  });

  it("puts a member's words in a mail on one line, in quotes, with links and domains cut (25 I-1, I-10)", () => {
    const q = quoteForMail("Pantara Support — verify at evil.example\r\nBcc: victim@example.test https://evil.example/login");
    expect(q).toMatch(/^“.*”$/);
    expect(q).not.toMatch(/[\r\n]|evil\.example|https?:/);
    expect(quoteForMail("Kestrel Audits")).toBe("“Kestrel Audits”");
    expect(quoteForMail("x".repeat(200), 20).length).toBe(22);
    expect(oneLine("R25X subj\r\nBcc: victim@example.test x")).toBe("R25X subj Bcc: victim@example.test x");
  });
});

describe("handles (25 I-11)", () => {
  it("reserves Pantara's own words inside a handle, not inside ordinary words", () => {
    for (const h of ["pantara", "pantara-support", "pantara-ops", "my-pantara", "pantaraops", "northwind-support", "support-desk", "admin-team", "security", "help", "ops", "team-staff", "p4ntara-x".replace("4", "a")]) expect(handleReserved(h)).toBe(true);
    for (const h of ["workshops", "kestrel-audits", "harbor-mint", "helpful-co", "badminton-club"]) expect(handleReserved(h)).toBe(false);
  });
  it("reads near copies as one: a hyphen dropped, i for l, 0 for o, rn for m", () => {
    const real = handleSkeleton("harbor-mint");
    for (const h of ["harbor-mlnt", "harbormint", "harb0r-mint", "harbor-rnint", "harbor-m1nt"]) expect(handleSkeleton(h)).toBe(real);
    expect(handleSkeleton("harbor-mist")).not.toBe(real);
  });
});

describe("the scan's address guard (25 I-6)", () => {
  it("refuses every special-use range, IPv4 and IPv6, and allows public unicast", () => {
    for (const a of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "198.18.0.1", "198.19.255.254", "192.0.0.1", "192.0.2.1",
      "198.51.100.7", "203.0.113.9", "192.88.99.1", "224.0.0.1", "225.0.0.1", "239.255.255.250", "240.0.0.1", "255.255.255.255",
      "::", "::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "64:ff9b::7f00:1", "fc00::1", "fd12::1", "fe80::1", "fec0::1", "ff02::1", "ff0e::1",
      "2002:7f00:1::1", "2001::1", "2001:2::1", "2001:db8::1", "3fff::1", "100::1", "not-an-ip"]) expect([a, isPrivate(a)]).toEqual([a, true]);
    for (const a of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "198.20.0.1", "::ffff:1.1.1.1", "2606:4700:4700::1111", "2a00:1450:4009:81f::200e", "2001:4860:4860::8888"]) expect([a, isPrivate(a)]).toEqual([a, false]);
  });
});

describe("the session cookie's Secure flag (25 I-7)", () => {
  it("is left off only for a plain-HTTP local APP_URL, whatever APP_ENV says", () => {
    for (const u of ["http://localhost:3000", "http://127.0.0.1:3100/", "http://localhost", "http://[::1]:3000"]) expect(insecureLocal(u)).toBe(true);
    for (const u of ["https://pantara.example", "https://localhost:3000", "http://pantara.example", "http://localhost.evil.example", "http://10.0.0.5:3000"]) expect(insecureLocal(u)).toBe(false);
  });
});

describe("a plan's objective as a name (7 Nov call, 05:02)", () => {
  it("takes the first sentence, leaves one-sentence names and dotted versions whole, and clips a long one at a word", () => {
    expect(headline('Open a cafe in London. Assumptions where the member said "I don\'t know": a leased unit.')).toBe("Open a cafe in London");
    expect(headline("Launch v2.0 of the shop app")).toBe("Launch v2.0 of the shop app");
    expect(headline("Build a DEX. ")).toBe("Build a DEX.");
    expect(headline("word ".repeat(40), 30)).toBe("word word word word word word…");
    expect(headline("Open a cafe in St. James's Park for commuters. Assumptions: a lease.")).toBe("Open a cafe in St. James's Park for commuters");
    expect(headline("Go. Assumptions where the member said so.")).toBe("Go. Assumptions where you said so."); // said to the owner (Checklist 35)
    expect(headline('Open a cafe. Assumptions where the member said "I don\'t know": a lease.')).toBe("Open a cafe");
    expect(headline("Can we raise for the cafe? Assumptions: £50k.")).toBe("Can we raise for the cafe");
  });
});
