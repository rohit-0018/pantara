// Settings · your profile after the client call of 2026-11-26 (41:14 to 43:01): two cards side by side, Pantara Life locked with "Part of
// House" off House, a picture picker with its three groups, a badge editor that saves only what is stored, one font, no duplicated card or
// "Acting as", the terms version at the foot, and no signal dot in the set-up list.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/settings" }));

import { CardsEditor } from "../ui/settings/CardsEditor";
import { PicturePicker, PictureArt } from "../ui/settings/PicturePicker";
import { BadgeEditor } from "../ui/settings/BadgeEditor";
import { ProfileEditor, ProfileSoon } from "../ui/settings/ProfileEditor";
import { Hero } from "../ui/settings/Hero";
import { SettingsRoom } from "../ui/settings/SettingsRoom";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../../../..", f), "utf8");
const me = { name: "Kim Osei", headline: "Head of audits", bio: "Ten years of audits." };
const blank = { line: null, hobbies: [], causes: [], charities: [], goals: [], place: null };
const cards = (house: boolean) => renderToStaticMarkup(<CardsEditor me={me} role="owner" saved={{ ...blank, line: "Weekend sailor" }} shown={{ line: "anyone" }} postedOn={null} workShown company="Osei Studio" house={house} badges={<span>Verified</span>} />);

describe("two cards side by side (\"One for work profile, one for Pantara Life\")", () => {
  it("draws the work profile and Pantara Life as two cards in the preview people meet, with the badges on the work card", () => {
    const html = cards(true);
    expect(html).toContain('aria-label="How people see your card"');
    expect(html).toContain('<article aria-label="Work profile"');
    expect(html).toContain('<article aria-label="Pantara Life"');
    expect(html).toContain("md:grid-cols-2");
    expect(html).toContain("Head of audits");
    expect(html).toContain("Owner · Osei Studio");
    expect(html).toContain("<span>Verified</span>");
    expect(html).not.toContain("Flip to their social side"); // two cards, not one that flips
  });

  it("off House, Pantara Life wears a lock and Part of House, and stays written and posted as before", () => {
    const off = cards(false);
    expect(off).toContain('href="/premium"');
    expect(off).toContain("Part of House");
    expect(off).toContain("Save the social card"); // every plan fills in and shows both cards (Plans doc); the lock is the Life place
    expect(cards(true)).not.toContain("Part of House");
  });

  it("with no name set, both avatars carry a letter (the email's, as the head and the picker do, else the company's), never a dot", () => {
    // the avatar is the picture they chose (PictureArt), which draws the letters when there is none
    const avatars = (html: string) => [...html.matchAll(/<span aria-hidden="true" class="absolute left-5 -bottom-8[^"]*"><span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);
    const noName = { name: null, headline: null, bio: null };
    const given = renderToStaticMarkup(<CardsEditor me={noName} role="owner" saved={blank} shown={{}} postedOn={null} workShown company="Dev Co" house initials="D" />);
    expect(avatars(given)).toEqual(["D", "D"]);
    const blankName = renderToStaticMarkup(<CardsEditor me={{ ...noName, name: "  " }} role="owner" saved={blank} shown={{}} postedOn={null} workShown company="Dev Co" house />);
    expect(avatars(blankName)).toEqual(["D", "D"]); // the company's first letter when no initials were handed in
    for (const html of [given, blankName]) { expect(html).not.toContain(">·<"); expect(avatars(html).every((a) => a && a.trim().length > 0)).toBe(true); }
  });

  it("Pantara Life lives on its own page: its card here leads there, with no form, no post, nothing of the old card shown", () => {
    // @spec Kirill 2026-12-03 · "social card is Pantara Life"; Checklist 82 · the questions are asked the first time someone opens Pantara Life
    const html = renderToStaticMarkup(<CardsEditor me={me} role="owner" saved={{ ...blank, line: "Weekend sailor" }} shown={{ line: "anyone" }} postedOn="1 Dec 2026" workShown company="Osei Studio" house soon />);
    expect(html).toContain('<article aria-label="Pantara Life"');
    expect(html).toContain('href="/life"');
    expect(html).toContain('href="/settings/work-card"'); // the work card's own who-sees-each-line (Checklist 79)
    expect(html).not.toContain("Save the social card");
    expect(html).not.toContain("Take it down");
    expect(html).not.toContain("Weekend sailor"); // what was written before stays saved, unshown
    expect(html).toContain("Head of audits"); // the work card as before
    expect(read("src/modules/accounts/ui/settings/CardsRoom.tsx")).toMatch(/const LIFE_SOON = true;/);
  });

  it("both cards wear the chosen picture; what a viewer meets is a chip, not a sentence; the profile opens from here when others can", () => {
    // @spec Kirill 2026-12-08 · "we will also finish up the profile front end"
    const html = renderToStaticMarkup(<CardsEditor me={me} role="owner" saved={blank} shown={{}} postedOn={null} workShown company="Osei Studio" house soon picture="house:1" profile="/record/osei/people/p1" />);
    expect((html.match(/<svg/g) ?? []).length).toBeGreaterThanOrEqual(2); // the House picture on both cards
    expect(html).toContain('href="/record/osei/people/p1"');
    expect(html).toContain("Sees your work card");
    expect(html).not.toContain("sees your work card.");
    expect(renderToStaticMarkup(<CardsEditor me={me} role="owner" saved={blank} shown={{}} postedOn={null} workShown company="Osei Studio" house soon />)).not.toContain("Open your profile");
  });

  it("the Pantara Life form is under the cards, and the work side is not summed up a second time", () => {
    const html = cards(true);
    expect(html.indexOf("How people see your card")).toBeLessThan(html.indexOf("Save the social card"));
    expect(html).not.toContain("Edit in Profile");
  });
});

describe("the profile picture: default, premium (House) and limited edition (Race)", () => {
  it("draws the three groups; House pictures lock off House; a Race edition opens with the face earned", () => {
    const off = renderToStaticMarkup(<PicturePicker initials="KO" house={false} face="Verdigris" />);
    for (const g of ["Default", "Premium", "Limited edition", "From the Race"]) expect(off).toContain(g);
    expect(off).toContain("House picture 1, part of House");
    expect(off).toContain('aria-label="Iron"');
    expect(off).toContain('aria-label="Verdigris"');
    expect(off).toContain('aria-label="Gold, earned at 200 confirmed jobs"');
    const on = renderToStaticMarkup(<PicturePicker initials="KO" house face={null} />);
    expect(on).not.toContain("part of House");
    expect(on).toContain('aria-label="Iron, earned at 75 confirmed jobs"');
  });

  it("the saved picture is marked, and drawn on the card in place of the initials (accounts.setPicture, 0112)", () => {
    const html = renderToStaticMarkup(<PicturePicker initials="KO" house face={null} picked="default:2" />);
    expect(html).toMatch(/aria-pressed="true"[^>]*aria-label="Default picture 3"/);
    expect(read("src/modules/accounts/ui/settings/PicturePicker.tsx")).not.toContain("Coming soon");
    expect(renderToStaticMarkup(<PictureArt picture="house:1" initials="KO" />)).toContain("<svg");
    expect(renderToStaticMarkup(<PictureArt picture={null} initials="KO" />)).toContain("KO");
  });
});

describe("the badge editor", () => {
  const rows = [
    { id: "investor", name: "Investor", pill: <span>Investor</span>, earned: true, how: "With an investor plan", saves: true, shown: false },
    { id: "race", name: "Gold", pill: <span>Gold on the Race</span>, earned: true, how: "75 confirmed jobs on the Race", shown: true },
    { id: "raiser", name: "Accredited raiser", pill: <span>Accredited raiser</span>, earned: false, how: "Close a raise and show its filing", shown: true },
  ];

  it("the investor badge saves through its act; an earned one without a stored choice is a switch that keeps nothing; an unearned one says how", () => {
    const html = renderToStaticMarkup(<BadgeEditor rows={rows} canEdit />);
    expect(html).toContain('name="show"'); // premium.showInvestorBadge reads `show`
    expect((html.match(/role="switch"/g) ?? []).length).toBe(2);
    expect(html).toContain("Close a raise and show its filing");
    expect(html).toContain("Shown on your record");
    expect(read("src/modules/accounts/ui/settings/BadgeEditor.tsx")).toContain("showInvestorBadgeAction");
  });

  it("someone who may not change the record reads the badges and why, with no switch", () => {
    const html = renderToStaticMarkup(<BadgeEditor rows={rows} canEdit={false} why="Only an owner can change the record." />);
    expect(html).not.toContain('role="switch"');
    expect(html).toContain("Only an owner can change the record.");
  });
});

describe("less text, one font, one of each (\"Why is this text here? ... these different fonts ... two of the same thing\")", () => {
  it("Profile is the form alone: no second card preview and no second copy of the record's show-profiles switch", () => {
    const html = renderToStaticMarkup(<ProfileEditor me={me} />);
    expect(html).not.toContain("Your work card");
    expect(html).not.toContain("Show profiles on the record");
    expect(html).toContain("Save profile");
  });

  it("what Pantara does not store yet (skills, roles before, a gallery) is switched off with Coming soon and saves nothing", () => {
    // @spec Kirill 2026-12-08 · "we will also finish up the profile front end"
    const html = renderToStaticMarkup(<ProfileSoon />);
    for (const t of ["Skills", "Track record", "Gallery"]) expect(html).toContain(`aria-label="${t}, coming soon"`);
    expect((html.match(/<fieldset disabled=""/g) ?? []).length).toBe(3);
    expect((html.match(/Coming soon/g) ?? []).length).toBe(3);
    expect(html).not.toContain("<form");
    expect(html).not.toMatch(/name="/); // nothing in it is posted
  });

  it("the head says no Acting as (the top bar does, with its switch), in the body face, and its to-do mark is a square with no dot", () => {
    const steps = [{ key: "a", label: "Second factor", act: "Turn on", href: "/settings#security", done: false }, { key: "b", label: "Password set", act: "Set", href: "/settings#security", done: true }];
    const html = renderToStaticMarkup(<Hero name="Kim Osei" email="kim@example.test" verified initials="KO" company={{ name: "Osei Studio", handle: "osei", role: "owner" }} steps={steps as never} />);
    expect(html).not.toContain("Acting as <b");
    expect(html).not.toContain("font-display");
    const css = read("src/modules/accounts/ui/settings/hero.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toContain(".sh-mark-todo::after");
    expect(css).toMatch(/\.sh-mark \{[^}]*border-radius: 5px/);
  });

  it("a room's heading is in the body face, and Settings draws no monospace", () => {
    const html = renderToStaticMarkup(<SettingsRoom id="x" title="Your cards"><p>x</p></SettingsRoom>);
    expect(html).toMatch(/<h2 class="[^"]*font-\[750\][^"]*">Your cards<\/h2>/);
    expect(html).not.toContain("font-display");
    for (const f of ["src/app/(member)/settings/page.tsx", "src/app/(member)/settings/two-factor.tsx", "src/modules/accounts/ui/settings/PreferencesRoom.tsx", "src/modules/accounts/ui/settings/OverviewRoom.tsx", "src/modules/accounts/ui/settings/SlimBand.tsx"]) {
      expect(read(f), f).not.toMatch(/font-mono|font-display/);
    }
  });

  it("the terms version is a small line at the foot, not on the Overview; the Profile tab holds the cards, the picture and the badges", () => {
    const page = read("src/app/(member)/settings/page.tsx");
    const foot = page.slice(page.indexOf("</SettingsTabs>"));
    expect(foot).toContain("<footer");
    expect(foot).toContain("version {terms.current.version}");
    expect(page.slice(0, page.indexOf("</SettingsTabs>"))).not.toContain("The terms you accepted");
    expect(page).toContain('sections: ["account", "cards", "picture", "badges"]');
    const account = page.slice(page.indexOf('<SettingsPanel tab="account">'), page.indexOf('<SettingsPanel tab="display">'));
    expect(account.indexOf("<CardsRoom")).toBeLessThan(account.indexOf('<SettingsRoom id="account"'));
    expect((account.match(/<CardsRoom/g) ?? []).length).toBe(1);
    expect(account).toContain('<SettingsRoom id="picture"');
    expect(account).toContain('<SettingsRoom id="badges"');
  });
});
