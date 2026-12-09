// The four states' figures and the three other views of Money (/money/[view]). The overview's "where it all stands" panel went with its
// redesign (2026-12-07); what the views still read of it is here: settled is netted per currency from the positions, the rest is the
// state's own sum.
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import { MONEY_STATES } from "../../queries";

export const settledBy = (d: MoneyBoard) => Object.fromEntries(d.positions.map((p) => [p.currency, p.settled]));
export const stateBy = (d: MoneyBoard, s: MoneyStates, k: (typeof MONEY_STATES)[number]) => (k === "settled" ? settledBy(d) : s.states[k].by);
export const MORE_VIEWS = [{ id: "assets", name: "Paid in what" }, { id: "cascade", name: "The cascade" }, { id: "pending", name: "Still to come" }] as const;
