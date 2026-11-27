"use client";
// Buy credits, where the rail's peek sends a member for more. No act sells credits yet (backend work), so the button is placed and says
// so when pressed, in a line beside it: never a fake purchase.
import { useState } from "react";

export function BuyCredits() {
  const [said, setSaid] = useState(false);
  return (
    <span className="inline-flex items-center gap-2.5">
      <button type="button" onClick={() => setSaid(true)} className="btn-depth btn-dark h-9 px-4 rounded-full bg-ink text-paper text-[13px] font-semibold">Buy credits</button>
      <span role="status" className="text-[12.5px] font-semibold text-ink-2">{said ? "Coming soon" : ""}</span>
    </span>
  );
}
