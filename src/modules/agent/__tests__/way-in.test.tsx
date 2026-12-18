// @spec Checklist 24 · one way in, three starting points, examples that fit what the member does
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio", useSearchParams: () => new URLSearchParams() }));
import { renderToStaticMarkup } from "react-dom/server";
import { GoalPick } from "../ui/GoalPick";
import { examplesFor, openings, reelTemplates, DEFAULT_MIX } from "../next";
import { Openings, ringCard } from "../ui/StudioChat";
import type { TemplateCard } from "@/modules/studio/ui/templates/shape";
import { readFileSync } from "node:fs";
import path from "node:path";

const TRADES = [
  ["starter-cafe", "Open a coffee shop"], ["starter-online-shop", "Start an online shop"], ["starter-local-agency", "Start a local services business"],
  ["starter-mobile-app", "Build a mobile app"], ["starter-bakery", "Open a bakery"], ["starter-restaurant", "Open a restaurant"],
  ["starter-meme-coin", "Launch a meme coin"], ["starter-dao", "Start a DAO"], ["starter-launchpad", "Start a token launchpad"], ["starter-nft-collection", "Launch an NFT collection"],
  ["token-launch", "A token, from schedule to launch"], ["dex-launch", "A decentralised exchange (a DEX), from contracts to first trades"],
  ["wallet-product", "A self-custody wallet people can download and use"], ["stablecoin-issue", "Issuing a stablecoin that holds its value against the dollar or pound"],
  ["swimming-pool", "A swimming pool built, from permit to first fill"], ["raise", "Raising money, and the paperwork under it"],
].map(([label, title]) => ({ label: label!, title: title! }));
const crypto = ["starter-meme-coin", "starter-dao", "starter-launchpad", "starter-nft-collection", "token-launch", "dex-launch", "wallet-product", "stablecoin-issue"];

describe("the Studio's way in", () => {
  it("offers three choices: Start a business, Run and grow, Something else", () => {
    const html = renderToStaticMarkup(<GoalPick goal={null} onPick={() => {}} other={null} onOther={() => {}} />);
    const labels = [...html.matchAll(/<span class="text-\[13\.5px\] font-semibold">([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(labels).toEqual(["Start a business", "Run and grow", "Something else"]);
    expect(html).not.toMatch(/>Both</);
  });
  it("shows no crypto to a member who does not work in it, and leads with a café, a shop, a service and an app", () => {
    const e = examplesFor(TRADES, { said: "", fields: [] });
    expect(e.trades.map((t) => t.label).filter((l) => crypto.includes(l))).toEqual([]);
    expect(e.first).toEqual([...DEFAULT_MIX]);
    const o = openings({ draft: null, waiting: 0, trades: e.trades, first: e.first, asks: ["Ask 1", "Ask 2", "Ask 3", "Ask 4", "Ask 5"], seed: 3, max: 9 });
    expect(o.filter((x) => x.template).slice(0, 4).map((x) => x.template)).toEqual([...DEFAULT_MIX]);
    expect(o.some((x) => !x.template)).toBe(true); // plain asks still mixed in
  });
  // @spec QA 16 Dec C · plan W-5: no crypto anywhere on the start screen, plain asks included
  it("mixes in no crypto ask for a member outside crypto, and keeps it for one in it", () => {
    const asks = ["Plan a launch for a meme coin", "Open a cafe with a small team"];
    const said = (m: { said: string; fields: string[] }) => { const e = examplesFor(TRADES, m); return openings({ draft: null, waiting: 0, trades: e.trades, first: e.first, crypto: e.crypto, asks, seed: 1, max: 60 }).map((x) => x.label); };
    expect(said({ said: "We run a bakery", fields: ["GN"] })).not.toContain(asks[0]);
    expect(said({ said: "We run a bakery", fields: ["GN"] })).toContain(asks[1]);
    expect(said({ said: "", fields: ["TK"] })).toContain(asks[0]);
  });
  // @spec QA 16 Dec M-1 · the Studio's starter cards follow the same rule as the shelf
  it("draws no crypto starter card for a member outside crypto", () => {
    const cards = [{ label: "starter-meme-coin", title: "Launch a meme coin" }, { label: "starter-nft", title: "Launch an NFT collection" }, { label: "starter-cafe", title: "Open a café" }];
    expect(examplesFor(cards, { said: "We run a bakery", fields: ["GN"] }).trades.map((c) => c.label)).toEqual(["starter-cafe"]);
    expect(examplesFor(cards, { said: "", fields: ["TK"] }).trades).toHaveLength(3);
  });
  // @spec QA 16 Dec 6 · design/32: a starter tile in the ring opens its template's questions, never a chat that spends a credit
  it("opens a starter tile's template from the cards the page hands the ring, and sends only a tile with none", () => {
    const card = (label: string, title: string, questions = 1) => ({ label, title, questions: Array.from({ length: questions }, (_, i) => ({ id: `q${i}`, ask: "?", options: [] })) }) as never as TemplateCard;
    const all = [card("starter-cafe", "Open a coffee shop"), card("starter-meme-coin", "Launch a meme coin"), card("swimming-pool", "Build a pool", 0)];
    const flowCards = examplesFor(all, { said: "We run a bakery", fields: ["GN"] }).trades; // as the page builds them
    expect(ringCard({ template: "starter-cafe" }, flowCards)?.title).toBe("Open a coffee shop"); // the flow opens, nothing is sent
    expect(ringCard({ template: "starter-meme-coin" }, flowCards)).toBeUndefined(); // gated out for a member outside crypto
    expect(ringCard({ template: "swimming-pool" }, flowCards)).toBeUndefined(); // no questions: the tile is sent as a message
    expect(ringCard({}, flowCards)).toBeUndefined(); // a plain ask
    const page = readFileSync(path.resolve(__dirname, "../../../app/(member)/studio/(list)/page.tsx"), "utf8");
    expect(page).toMatch(/const flowCards = examplesFor\(all, member\)\.trades;/);
    expect(page).toContain("flowCards={flowCards}");
  });
  it("puts what the member does first", () => {
    expect(examplesFor(TRADES, { said: "Family bakery in Leeds, sourdough and cakes", fields: ["GN"] }).first[0]).toBe("starter-bakery");
    expect(examplesFor(TRADES, { said: "Restaurant and bar", fields: [] }).first[0]).toBe("starter-restaurant");
  });
  it("keeps crypto for a member in crypto, by its fields or its own words", () => {
    for (const m of [{ said: "", fields: ["TK"] }, { said: "We build DeFi protocols", fields: [] }, { said: "Web3 studio", fields: ["FE"] }]) {
      const e = examplesFor(TRADES, m);
      expect(e.trades.map((t) => t.label)).toEqual(expect.arrayContaining(crypto));
    }
    expect(examplesFor(TRADES, { said: "Token launches for founders", fields: [] }).first[0]).toBe("starter-launchpad");
  });
  // @spec QA 15 Dec W-5 · the reel above the box: no starter cards, crypto only for a member in crypto
  it("the template reel draws no starters and no crypto for a member outside it", () => {
    const reel = reelTemplates(TRADES, { said: "We run a bakery", fields: ["GN"] }).map((t) => t.label);
    expect(reel.filter((l) => l.startsWith("starter-"))).toEqual([]);
    expect(reel.filter((l) => crypto.includes(l))).toEqual([]);
    expect(reel).toEqual(["swimming-pool", "raise"]);
    expect(reelTemplates(TRADES, { said: "", fields: ["TK"] }).map((t) => t.label)).toEqual(expect.arrayContaining(["token-launch", "dex-launch", "wallet-product"]));
  });
  // @spec QA 15 Dec W-6 · only words that name the work pull a trade forward
  it("words like under, their, working and own pull nothing forward, so the app stays in the ring", () => {
    const m = { said: "Brand design agency working under their own name for clients", fields: ["DS"] };
    const e = examplesFor(TRADES, m);
    expect(e.first).toEqual([...DEFAULT_MIX]);
    const o = openings({ check: true, draft: null, waiting: 0, trades: e.trades, first: e.first, asks: ["Ask 1", "Ask 2", "Ask 3", "Ask 4", "Ask 5"], seed: 7, max: 9 });
    expect(o.map((x) => x.template)).toContain("starter-mobile-app");
    expect(o.map((x) => x.template)).not.toContain("raise");
  });
  // @spec QA 15 Dec W-8, 16 Dec D · touch-sized by width (the unlayered `* { min-width: 0 }` beats min-w-*); the bars are covered by Previous and Next
  it("Previous and Next take 44 px on touch; the bars are not separate stops", () => {
    const html = renderToStaticMarkup(<Openings pool={[{ label: "One", say: "One" }, { label: "Two", say: "Two" }, { label: "Three", say: "Three" }]} held={false} disabled={false} onSay={() => {}} />);
    for (const name of ["Previous idea", "Next idea"]) expect(html).toMatch(new RegExp(`aria-label="${name}" class="[^"]*tap-44 pointer-coarse:w-11`));
    expect(html).not.toContain('role="tab"');
    expect(html.match(/<button type="button" tabindex="-1" class="h-1\.5/g)).toHaveLength(3);
  });
});
