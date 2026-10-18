// Every operator page checks for itself: a client navigation can render a page without its layout, so the layout's check alone let a stranger read /ops (24 E-1).
import { notFound } from "next/navigation";
import { viewer } from "@/core/session";

export async function operatorOnly() {
  const actor = await viewer();
  if (!actor?.operator) notFound();
  return actor;
}
