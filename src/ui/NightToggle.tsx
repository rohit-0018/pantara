"use client";
// The night theme's hands: on while its page is mounted, off the moment the member walks to a page that does not wear it.
import { useEffect } from "react";

export function NightToggle() {
  useEffect(() => {
    document.documentElement.setAttribute("data-night", "");
    return () => document.documentElement.removeAttribute("data-night");
  }, []);
  return null;
}
