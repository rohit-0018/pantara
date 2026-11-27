// Conversations removed for good (design/29 §Deleting a conversation): turns, cards and pins; work posted from them stays.
import type { Tx } from "../db/client";
import { dropThreadFiles } from "./thread-files";

export async function forgetThreads(t: Tx, threadIds: string[]) {
  if (!threadIds.length) return;
  await dropThreadFiles(t, threadIds); // the files kept with them (design/31 G4)
  await t.deleteFrom("studio_pins").where("kind", "=", "thread").where("ref_id", "in", threadIds).execute();
  await t.deleteFrom("assistant_turns").where("thread_id", "in", threadIds).execute();
  await t.deleteFrom("assistant_threads").where("id", "in", threadIds).execute();
}
