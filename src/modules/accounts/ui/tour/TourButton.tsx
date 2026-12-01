"use client";
// Help's way to run the tour again (./Tour): it asks the tour, mounted once in the frame, to start from its welcome.
import { TOUR_EVENT } from "./steps";

/** The button, in the look of the row it sits in (className), or the house's dark pill. */
export function TourButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(TOUR_EVENT))}
      className={className ?? "inline-flex items-center gap-2 h-10 px-4 rounded-full bg-ink text-paper text-[13.5px] font-semibold cursor-pointer"}>
      Take the tour
    </button>
  );
}
