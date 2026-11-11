// The offer said against what was posted (pantara1 brick "£1,800 over your price, 7 days past it").
import { describe, expect, it } from "vitest";
import { againstPosted } from "../ui/job/OfferBoard";

const job = { price: 300000n, currency: "GBP", deadline: new Date("2026-12-04T18:00:00Z") };
const at = (days: number) => new Date(job.deadline.getTime() + days * 86_400_000);

describe("againstPosted", () => {
  it("says over and past", () => expect(againstPosted({ price: 340000n, deadline: at(7) }, job)).toBe("£400 over your price, 7 days past it."));
  it("says under and inside", () => expect(againstPosted({ price: 270000n, deadline: at(-1) }, job)).toBe("£300 under your price, 1 day inside it."));
  it("an ask to take it as posted says so (0082)", () => expect(againstPosted({ price: null, deadline: null }, job)).toBe("Asks to take it as posted: your price, your date."));
  it("a date of their own on a job with none", () => expect(againstPosted({ price: 300000n, deadline: at(3) }, { ...job, deadline: null })).toBe("Your price, with a date of their own."));
});
