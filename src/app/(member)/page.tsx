import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { Room, Display, Lead, ButtonLink, Card, Meta } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";

export const metadata = { title: "Home" };

export default async function Home() {
  const actor = await viewer();
  if (!actor) redirect("/welcome");
  return (
    <div className="grid gap-6 pt-2">
      <Room tone="dark">
        <Display size="hero">Ask for anything.<br />Offer anything back.</Display>
        <Lead className="mt-4 text-oink-2">Money moves when you both say so. You name the price. You name the deadline. Nobody else does.</Lead>
        <div className="mt-6 flex gap-3 flex-wrap">
          <ButtonLink href="/market">Browse the market</ButtonLink>
          <ButtonLink href="/studio" tone="quiet">Describe what you need</ButtonLink>
        </div>
      </Room>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <Meta>Waiting on you</Meta>
          <EmptyState title="Nothing yet" what="Jobs you hold and jobs you posted will show here, soonest deadline first, once you have some." next={{ label: "Open the market", href: "/market" }} />
        </Card>
        <Card>
          <Meta>Your record</Meta>
          <EmptyState title="A record starts empty" what="Every line on it is written by a counterparty who confirmed your work. You cannot write a word of it." next={{ label: "See your record", href: `/record/${actor.companyHandle ?? ""}` }} />
        </Card>
      </div>
    </div>
  );
}
