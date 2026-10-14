// A record view: a count by kind of viewer and country, nothing identifying (SPEC §How a record looks · 10, U5).
import { db } from "./db/client";
import type { ViewerKind } from "./visibility";
import { log } from "./log";

/** Fire-and-forget from a page; returns the promise so a test can await it. */
export function noteRecordView(companyId: string, kind: ViewerKind, country: string | null): Promise<void> {
  if (kind === "self" || kind === "operator") return Promise.resolve();
  return db().insertInto("record_views").values({ company_id: companyId, viewer_kind: kind, country }).execute().then(() => undefined).catch((e) => log.warn({ err: String(e) }, "record view not counted"));
}
