// Which scene a template's card wears (Kirill 2026-11-22: "background imagery or animation can vary by industry, including cafés,
// restaurants, fintech, and meme coins"). A known template by its label; a new one by what its title says it is; else by its field.
// The scenes are placeholders drawn in code (TemplateScene) until the final art arrives.

export type SceneKind =
  | "cafe" | "restaurant" | "meme" | "fintech" | "token" | "stable" | "exchange" | "bridge" | "app" | "legal" | "vote" | "split"
  | "build" | "rack" | "code" | "data" | "report" | "shield" | "alarm" | "capital" | "art";

const BY_LABEL: Record<string, SceneKind> = {
  raise: "capital", "swimming-pool": "build", "app-surface": "app", "wallet-product": "app", "validator-business": "rack",
  "company-start": "legal", "dao-setup": "vote", "rwa-tokenisation": "split", "bridge-build": "bridge", "developer-platform": "code",
  "dex-launch": "exchange", "lending-market": "exchange", "nft-collection": "art", "payments-product": "fintech", "settlement-layer": "bridge",
  "data-product": "data", "research-report": "report", "audit-and-ship": "shield", "incident-recovery": "alarm", "stablecoin-issue": "stable",
  "token-launch": "token",
};

// read in order: the first that matches wins, so "a meme coin" is a meme before it is a token
const BY_WORDS: [RegExp, SceneKind][] = [
  [/caf[eé]|coffee/i, "cafe"], [/restaurant|kitchen|bistro|food truck|takeaway/i, "restaurant"], [/\bmeme/i, "meme"],
  [/fintech|payment|\bcard\b|banking/i, "fintech"], [/stablecoin|pegged/i, "stable"], [/\bpool\b|construct|renovat|fit-out|build(ing)? a (house|home)/i, "build"],
  [/\bdao\b|voting/i, "vote"], [/tokenis|tokeniz|real.world asset/i, "split"], [/\bnft\b|art collection|collectible/i, "art"],
  [/exchange|\bdex\b|trading|lending/i, "exchange"], [/bridge/i, "bridge"], [/validator|node|infrastructure/i, "rack"],
  [/\bsdk\b|developer|\bapi\b/i, "code"], [/audit|security/i, "shield"], [/hack|incident|recover/i, "alarm"],
  [/research|report/i, "report"], [/\bdata\b|analytics|dashboard/i, "data"], [/rais(e|ing)|fundrais|invest/i, "capital"],
  [/legal|company|contract|licen[cs]e|incorporat/i, "legal"], [/\bapp\b|mobile|wallet|front end|website/i, "app"], [/token|coin/i, "token"],
];

const BY_FIELD: Record<string, SceneKind> = { CP: "capital", CT: "build", FE: "app", IN: "rack", LE: "legal", PR: "exchange", RS: "data", SC: "shield", TK: "token", DS: "art", GR: "data", CM: "app", IT: "rack", GN: "app" };

export function sceneOf(label: string, fieldId: string, title = ""): SceneKind {
  return BY_LABEL[label] ?? BY_WORDS.find(([re]) => re.test(title))?.[1] ?? BY_FIELD[fieldId] ?? "app";
}
