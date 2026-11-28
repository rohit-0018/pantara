// What each platform template asks before it fits (client call 2026-10-19, item 34: the base template is the minimum, then "you can
// prompt questions … how many chefs would you like? Would you like to rent?"). Kept apart from cuts.ts, keyed by the template's label.
// The first choice of every question is the template as written; another choice drops rows by the template's own seq, or adds rows
// (numbered from 101, so they never collide with the template's). Rows carry no prices, as in cuts.ts.
import type { Question } from "../../../src/core/ports/engine";
import { withHave } from "./cut-have";

const ASKED: Record<string, Question[]> = {
  "settlement-layer": [
    { id: "core", ask: "Is the settlement core already written?", options: [
      { value: "no", label: "No, it needs building" },
      { value: "yes", label: "Yes, the contracts exist", drop: [1] },
    ] },
    { id: "issuer", ask: "Where is the issuer?", options: [
      { value: "ew", label: "England and Wales" },
      { value: "own", label: "Elsewhere, and we have our own counsel", drop: [5] },
    ] },
    { id: "surface", ask: "Do people use it through your own interface?", options: [
      { value: "yes", label: "Yes, through our own app" },
      { value: "no", label: "No, through integrators and the API", drop: [7] },
    ] },
    { id: "ordering", ask: "Does it order its own transactions?", options: [
      { value: "own", label: "Yes, it runs its own sequencer" },
      { value: "shared", label: "No, it settles on a shared chain", drop: [9] },
    ] },
  ],
  "token-launch": [
    { id: "opinion", ask: "Is there a legal opinion on the token already?", options: [
      { value: "no", label: "Not yet" },
      { value: "yes", label: "Yes, we have one", drop: [4] },
    ] },
    { id: "uk", ask: "Will the token be promoted to people in the UK?", options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No, it is not offered in the UK", drop: [5] },
    ] },
    { id: "raise", ask: "Are you raising money against the token before launch?", options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Yes, with token warrants", add: [
        { seq: 101, typeCode: "CAP.TOKEN", field: "CP", title: "Token warrants placed ahead of launch", phase: "ground", dependsOn: [1, 4],
          scope: "Warrants on the token, placed with investors before the launch, on the schedule and opinion already written.",
          criteria: ["Signed warrants for every investor in the round", "The amounts reconcile to the emission schedule", "The terms match the issuance opinion"] },
      ] },
    ] },
  ],
  "audit-and-ship": [
    { id: "baseline", ask: "Has this codebase been audited before?", options: [
      { value: "yes", label: "Yes, there is an audited baseline" },
      { value: "no", label: "No, never", drop: [1] },
    ] },
    { id: "watching", ask: "Is monitoring already in place?", options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Yes, we are watched and paged", drop: [4] },
    ] },
    { id: "oncall", ask: "Do you want someone on call once it is live?", options: [
      { value: "no", label: "No" },
      { value: "yes", label: "Yes, for the first months", add: [
        { seq: 101, typeCode: "SEC.INCIDENT", field: "SC", title: "Incident response for the first ninety days live", phase: "ship", dependsOn: [5],
          scope: "A security firm on call for ninety days from release: who is paged, how fast they answer, and what they may pause.",
          criteria: ["A signed retainer naming the response time", "A tested way to reach them at any hour", "A written list of what they may pause, and how"] },
      ] },
    ] },
  ],
  "app-surface": [
    { id: "brand", ask: "Do you have a brand already (a mark, colours, type)?", options: [
      { value: "no", label: "No, it needs making" },
      { value: "yes", label: "Yes, we have one", drop: [1] },
    ] },
    // design/32: screens already designed leave the screen job out; a phone app is its own build
    { id: "screens", ask: "Are the screens already designed?", why: "Finished designs leave the screen design job out.", options: [
      { value: "no", label: "No, they need designing" },
      { value: "yes", label: "Yes, we have the designs", drop: [3] },
    ] },
    { id: "phone", ask: "Do people also need it as a phone app?", why: "An app in the app stores is a separate build from the web surface.", options: [
      { value: "no", label: "No, the web is enough" },
      { value: "yes", label: "Yes, an iPhone and Android app too", add: [
        { seq: 102, typeCode: "FE.APP.SURFACE", field: "FE", title: "iPhone and Android app over the same live system", phase: "build", dependsOn: [2],
          scope: "A phone app built from the same components, against the same live system, published to both app stores.",
          criteria: ["Published in the App Store and Google Play", "Every flow of the web surface works in the app", "Crash-free for a week of real use"] },
      ] },
    ] },
    { id: "docs", ask: "Will other people build on it?", options: [
      { value: "no", label: "No, it is just the app" },
      { value: "yes", label: "Yes, it needs documenting", add: [
        { seq: 101, typeCode: "DES.DOC", field: "DS", title: "Documentation for the people who build on it", phase: "ship", dependsOn: [4],
          scope: "How to use and build on the surface, written for a developer who has not seen it, from the live system.",
          criteria: ["A getting-started page a new developer follows to a working call", "Every public screen or endpoint described", "Reviewed by someone outside the team"] },
      ] },
    ] },
  ],
  raise: [
    { id: "entity", ask: "Is there a company for the money to go into?", options: [
      { value: "no", label: "Not yet" },
      { value: "yes", label: "Yes, it is formed", drop: [1] },
    ] },
    { id: "instrument", ask: "What are you raising on?", options: [
      { value: "safe", label: "A SAFE or convertible, priced later" },
      { value: "priced", label: "A priced round now", drop: [2] },
      { value: "token", label: "Token warrants", drop: [2, 5], add: [
        { seq: 101, typeCode: "CAP.TOKEN", field: "CP", title: "The token warrants, and what they convert into", phase: "ground", dependsOn: [1],
          scope: "Warrants on a future token: the amount, the discount and what happens if no token launches.",
          criteria: ["A term sheet both sides have signed", "What happens without a token is written down", "A legal reviewer has read it"] },
      ] },
    ] },
    { id: "investors", ask: "Do you know who to raise from?", options: [
      { value: "no", label: "Not yet" },
      { value: "yes", label: "Yes, we have them in mind", drop: [3] },
    ] },
  ],
};

/** Each with "What do you already have?" first (cut-have.ts, design/32). */
export const CUT_QUESTIONS: Record<string, Question[]> = Object.fromEntries(Object.entries(ASKED).map(([label, qs]) => [label, withHave(label, qs)]));
