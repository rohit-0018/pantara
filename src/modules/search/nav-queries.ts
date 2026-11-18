// What a company has done, for the places that open one after another (./unlock): its jobs and its conversations, read once per page
// by the frame and by Home. search composes other modules' reads (it is one of the aggregators); nothing here writes.
import { jobSteps } from "@/modules/jobs/rail-queries";
import { hasConversation } from "@/modules/messages/queries";
import type { Steps } from "./unlock";

export async function stepsOf(companyId: string): Promise<Steps> {
  const [jobs, talk] = await Promise.all([jobSteps(companyId), hasConversation(companyId)]);
  return { ...jobs, talk };
}
