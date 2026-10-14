import { viewer } from "@/core/session";
import { Room, Display, Lead } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Market" };

// Read-only until the jobs module lands (design/12-plan week 2); it still says plainly that it is empty.
export default async function Market() {
  const actor = await viewer();
  return (
    <div className="grid gap-6 pt-2">
      <Room>
        <Display>The Market</Display>
        <Lead className="mt-2">Open jobs with a price, a deadline and what done means. Anyone can read them; acting needs an account.</Lead>
      </Room>
      <EmptyState title="No open jobs" what="Jobs appear here the moment somebody posts one. Nothing on this page is generated." next={actor ? { label: "Describe what you need", href: "/studio" } : { label: "Join to post the first", href: "/join?to=/market" }} />
    </div>
  );
}
