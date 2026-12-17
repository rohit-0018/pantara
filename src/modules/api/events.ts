// Work another AI tool sent becomes a job when its draft is posted, by the tool's own key or later by the owner from Post a job: the
// posting's event names the draft, and the work the tool sent is tied to the job, so the tool can fetch it and its receipt (Part 5 item 75).
import { onEvent } from "@/core/events";

onEvent("job.posted", "api.workPosted", async (e, t) => {
  const draftId = (e.data as { draftId?: unknown } | null)?.draftId;
  if (typeof draftId !== "string" || !/^[0-9a-f-]{36}$/i.test(draftId)) return;
  await t.updateTable("api_work").set({ job_id: e.subjectId, posted_at: new Date() }).where("draft_id", "=", draftId).where("job_id", "is", null).execute();
});
