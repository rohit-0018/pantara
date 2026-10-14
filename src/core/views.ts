// A record view: a count by kind of viewer and country, nothing identifying (SPEC §How a record looks · 10, U5).
import { db } from "./db/client";
import type { ViewerKind } from "./visibility";
import { log } from "./log";

export function noteRecordView(companyId: string, kind: ViewerKind, country: string | null) {
  if (kind === "self" || kind === "operator") return;
  db().insertInto("record_views").values({ company_id: companyId, viewer_kind: kind, country }).execute().catch((e) => log.warn({ err: String(e) }, "record view not counted"));
}
