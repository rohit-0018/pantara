// "What do you already have?" for the platform's older templates (design/32), as the starters ask it: one question, several answers, first.
// Each answer leaves out the rows for what the member already has, by the template's own seq. The yes/no questions it gathers ("Is the
// company already formed?", "Do you have a brand already?") are folded into it, so nothing is asked twice: `folds` names them.
import type { Question } from "../../../src/core/ports/engine";

type Have = { folds: string[]; options: { value: string; label: string; drop: number[] }[] };
const WHY = "Anything you already have is left out of the plan, so you only pay for what is missing.";

export const CUT_HAVE: Record<string, Have> = {
  "settlement-layer": { folds: ["core"], options: [
    { value: "core", label: "The settlement core contracts", drop: [1] },
    { value: "opinion", label: "A legal opinion on the token", drop: [5] },
    { value: "indexer", label: "An indexer that survives reorgs", drop: [6] },
  ] },
  "token-launch": { folds: ["opinion"], options: [
    { value: "schedule", label: "An emission and unlock schedule", drop: [1] },
    { value: "opinion", label: "A legal opinion on the token", drop: [4] },
  ] },
  "audit-and-ship": { folds: ["watching"], options: [
    { value: "tests", label: "An invariant test suite", drop: [2] },
    { value: "monitoring", label: "Monitoring that pages someone", drop: [4] },
  ] },
  "app-surface": { folds: ["brand", "screens"], options: [
    { value: "brand", label: "A brand: mark, colours and type", drop: [1] },
    { value: "components", label: "A component library", drop: [2] },
    { value: "screens", label: "The screens, designed", drop: [3] },
  ] },
  raise: { folds: ["entity", "investors"], options: [
    { value: "entity", label: "A company for the money to go into", drop: [1] },
    { value: "investors", label: "Investors in mind to raise from", drop: [3] },
  ] },
  "dex-launch": { folds: [], options: [
    { value: "model", label: "A pricing and fee model for the pools", drop: [1] },
    { value: "indexer", label: "An indexer of pools and trades", drop: [4] },
  ] },
  "lending-market": { folds: [], options: [
    { value: "rules", label: "Interest rate and collateral rules", drop: [1] },
    { value: "monitoring", label: "Monitoring of loan health", drop: [8] },
    { value: "retainer", label: "A security team on call", drop: [9] },
  ] },
  "stablecoin-issue": { folds: ["entity"], options: [
    { value: "entity", label: "A company to issue the coin", drop: [1] },
    { value: "opinion", label: "A legal opinion on what the coin is", drop: [2] },
    { value: "rules", label: "Peg, issuing and redemption rules", drop: [3] },
  ] },
  "bridge-build": { folds: ["retainer"], options: [
    { value: "finality", label: "Finality measured on both networks", drop: [1] },
    { value: "indexer", label: "An indexer that tracks each transfer", drop: [4] },
    { value: "retainer", label: "A security team on call", drop: [9] },
  ] },
  "validator-business": { folds: ["entity"], options: [
    { value: "entity", label: "A company to run the business", drop: [1] },
    { value: "monitoring", label: "Uptime monitoring and alerts", drop: [3] },
    { value: "retainer", label: "A security team on call", drop: [8] },
  ] },
  "wallet-product": { folds: ["screens"], options: [
    { value: "screens", label: "The screens, designed", drop: [1] },
    { value: "access", label: "An accessibility check of the screens", drop: [4] },
  ] },
  "nft-collection": { folds: ["rights"], options: [
    { value: "rights", label: "The artwork rights, signed over to the project", drop: [1] },
    { value: "identity", label: "A collection name and look", drop: [2] },
  ] },
  "dao-setup": { folds: ["wrapper"], options: [
    { value: "wrapper", label: "A legal body behind the DAO", drop: [1] },
    { value: "rules", label: "Written voting rules", drop: [2] },
    { value: "contributors", label: "Contributor agreements", drop: [3] },
    { value: "handbook", label: "A members' handbook", drop: [6] },
  ] },
  "rwa-tokenisation": { folds: ["holder"], options: [
    { value: "holder", label: "A company that holds the asset", drop: [1] },
    { value: "opinion", label: "A legal opinion on the digital shares", drop: [2] },
    { value: "rules", label: "Written holder rules", drop: [3] },
  ] },
  "payments-product": { folds: ["company"], options: [
    { value: "company", label: "A company to sign merchants", drop: [1] },
    { value: "guide", label: "A merchant integration guide", drop: [5] },
    { value: "monitoring", label: "Monitoring of payments and payouts", drop: [6] },
  ] },
  "company-start": { folds: ["entity", "brand"], options: [
    { value: "entity", label: "The company, already formed", drop: [1] },
    { value: "assigned", label: "Founder work signed over to it", drop: [2] },
    { value: "brand", label: "A name and logo you are happy with", drop: [4] },
  ] },
  "data-product": { folds: ["indexed"], options: [
    { value: "indexed", label: "The raw on-chain data, indexed", drop: [1] },
    { value: "monitoring", label: "Monitoring of data freshness", drop: [4] },
    { value: "dictionary", label: "A data dictionary for customers", drop: [5] },
  ] },
  "developer-platform": { folds: ["ownership", "backend"], options: [
    { value: "ownership", label: "All the code signed over to the company", drop: [1] },
    { value: "backend", label: "A working backend serving the data", drop: [3] },
    { value: "docs", label: "Developer documentation", drop: [4] },
    { value: "monitoring", label: "Uptime and error monitoring", drop: [5] },
  ] },
  "incident-recovery": { folds: ["contained"], options: [
    { value: "contained", label: "The attack stopped and its cause found", drop: [1] },
    { value: "alerts", label: "Alerts for the attack pattern", drop: [3] },
    { value: "tests", label: "Tests covering the exploited path", drop: [4] },
  ] },
  "research-report": { folds: ["data"], options: [
    { value: "data", label: "The data the report will use", drop: [1] },
    { value: "calls", label: "Calls with the companies it names", drop: [4] },
  ] },
  "swimming-pool": { folds: ["permit"], options: [
    { value: "permit", label: "The drawings and the building permit", drop: [1] },
    { value: "dug", label: "The hole dug and the spoil gone", drop: [2] },
  ] },
};

/** A template's questions with "What do you already have?" first and the questions it gathers taken out; unchanged when it has none. */
export function withHave(label: string, questions: Question[]): Question[] {
  const h = CUT_HAVE[label];
  if (!h) return questions;
  const have: Question = { id: "have", ask: "What do you already have?", multi: true, why: WHY, options: [{ value: "none", label: "Nothing yet, start from zero" }, ...h.options] };
  return [have, ...questions.filter((q) => !h.folds.includes(q.id))];
}
