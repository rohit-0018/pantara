import { redirect } from "next/navigation";
import { viewer } from "@/core/session";

export default async function OwnRecord() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/record");
  if (!actor.companyHandle) redirect("/settings");
  redirect(`/record/${actor.companyHandle}`);
}
