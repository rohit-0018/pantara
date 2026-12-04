"use server";
import { shareWork, unshareWork } from "@/modules/studio/acts/share";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { quoteAiWork, runAiWork, editAiWork, sizeAiChange, changeAiWork, setAiVersions } from "@/modules/studio/acts/ai-work";
import { viewer } from "@/core/session";
import { pieceChoice } from "./piece-choice";
import { workLive, aiWorkPrice, type WorkLive } from "@/modules/studio/ai-queries";

const str = (d: FormData, k: string) => { const v = d.get(k); return typeof v === "string" ? v : undefined; };

export async function quoteAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return quoteAiWork({ planId: d.get("planId"), seq: Number(d.get("seq")), redo: d.get("redo") === "1", ...(await pieceChoice()) });
}

export async function runAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return runAiWork({ quoteId: str(d, "quoteId") });
}

/** recolour arrives as "from>to" pairs, one field each. */
export async function editAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const recolour = d.getAll("recolour").filter((v): v is string => typeof v === "string").map((v) => { const [from, to] = v.split(">"); return { from, to }; });
  const concept = str(d, "concept");
  return editAiWork({ workId: str(d, "workId"), name: str(d, "name"), tagline: str(d, "tagline"), recolour, ...(concept !== undefined && { concept: Number(concept) }) });
}

export async function sizeAiChangeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const raw = d.get("files"); let files: unknown; try { files = typeof raw === "string" && raw ? JSON.parse(raw) : undefined; } catch { files = null; }
  return sizeAiChange({ workId: str(d, "workId"), ask: str(d, "ask"), files });
}

export async function setAiVersionsAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return setAiVersions({ quoteId: str(d, "quoteId"), versions: Number(str(d, "versions")) });
}

export async function shareWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return shareWork({ workId: str(d, "workId") }); }
export async function unshareWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return unshareWork({ workId: str(d, "workId") }); }

export async function changeAiWorkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  return changeAiWork({ quoteId: str(d, "quoteId") });
}

/** A piece the conversation follows while it runs (agent/ui/WorkPart): the company's own work only. */
export async function workLiveAction(workId: string, full = false): Promise<WorkLive | null> {
  const actor = await viewer();
  return actor?.companyId ? workLive(String(workId).slice(0, 36), actor.companyId, full === true) : null;
}

/** The most a first run costs this company (a large piece), for a one-tap "Build it · up to N credits". */
export async function runCeilingAction(): Promise<number | null> {
  const actor = await viewer();
  return actor?.companyId ? aiWorkPrice(actor.companyId) : null;
}
