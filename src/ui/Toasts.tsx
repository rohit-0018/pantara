"use client";
// One Sonner toaster for the app, and the two things ActForm hands it: a sentence that would be lost on leaving, and a milestone's confetti (design/11).
import { Toaster as Sonner, toast } from "sonner";
import type { Outcome } from "@/core/act";
import { BrandMark } from "./brand/BrandMark";

const BRAND = ["#ff4d2e", "#e0b843", "#12b76a", "#2a1646"];

/** A toast is a surface chip with a hairline ring: the card ground and its ink, so it reads in both themes. It was bg-ink, and the ink is
 *  white at night (design/11), so at night every toast was a white chip. */
export const TOAST_CLASS = "flex items-center gap-3 w-full rounded-[18px] bg-surface text-ink ring-1 ring-line shadow-[var(--lift-2)] font-sans text-[13.5px] leading-snug px-4 py-3";

export function Toaster() {
  return (
    <Sonner position="bottom-right" offset={{ right: 24, bottom: 88 }} mobileOffset={{ left: 16, right: 16, bottom: 72 }} duration={5000}
      toastOptions={{ unstyled: true, classNames: { toast: TOAST_CLASS, icon: "shrink-0", actionButton: "ml-auto font-bold underline" } }} />
  );
}

/** The sentence an act said, read on the page the member lands on; the form that printed it has gone with the old page. It opens on the
 *  mark with its green square ticked (Kirill 2026-12-08: the brand in the app's shared moments). */
export function sayLeft(o: Outcome) { if (o.ok) toast(o.says, { icon: <BrandMark moment="tick" size={18} /> }); }

/** An act that names a milestone (jobs.confirm settled, premium subscribe paid): one short burst, never under reduced motion. */
export function celebrate(o: Outcome) {
  if (!o.ok || !(o.shows as { milestone?: string } | undefined)?.milestone) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  void import("canvas-confetti").then(({ default: confetti }) => confetti({ particleCount: 70, spread: 70, startVelocity: 35, ticks: 60, origin: { y: 0.7 }, colors: BRAND, disableForReducedMotion: true }));
}
