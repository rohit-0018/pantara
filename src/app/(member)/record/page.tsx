import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { NeedsCompany } from "@/ui/NeedsCompany";

export default async function OwnRecord() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/record");
  if (!actor.companyHandle) return <NeedsCompany actor={actor} place="Your record" />;
  redirect(`/record/${actor.companyHandle}`);
}
