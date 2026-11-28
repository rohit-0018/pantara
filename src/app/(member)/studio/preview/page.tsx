// Every action and reaction the Studio's conversation can draw, side by side with sample data (user 2026-11-28: "do a simulation of every
// action that can happen in the Studio and let me know how the UI looks"). The real parts (TurnParts' Turn, AskChips, Waiting, Versions)
// in the conversation's own markup, so what shows here is what the Studio shows. On this machine only: anywhere else it is not found.
import { notFound } from "next/navigation";
import { env } from "@/core/env";
import { StudioPreview } from "./preview-ui";

export const metadata = { title: "Studio preview", robots: { index: false } };

export default function Preview() {
  if (env().APP_ENV !== "local") notFound();
  return <StudioPreview />;
}
