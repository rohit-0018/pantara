// Contacts (design/42) is built but not shown yet (ui/nav-places HIDDEN_PLACES, Rohit 2026-12-09): every page under it is not found.
import { notFound } from "next/navigation";
import { isHidden } from "@/ui/nav-places";

export default function ContactsLayout({ children }: { children: React.ReactNode }) {
  if (isHidden("/contacts")) notFound();
  return children;
}
