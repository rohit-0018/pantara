// @spec Checklist 24 · one way in, three starting points, examples that fit what the member does
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { GoalPick } from "../ui/GoalPick";
import { examplesFor, openings, DEFAULT_MIX } from "../next";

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
});
