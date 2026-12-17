"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op";
import { toMinor } from "@/core/money";
import { answerLife, saveLife, draftLife, setCofounding, askIntro } from "@/modules/accounts/acts/life";
import { postSocialCard } from "@/modules/accounts/acts/cards";
import { listFrom, LIFE_LINE_KEYS } from "@/modules/accounts/cards";
import { setWorkCard, addOffer, removeOffer } from "@/modules/records/acts/work-card";
import { WORK_LINE_KEYS } from "@/modules/records/work-card";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const tri = (v: string | undefined) => (v === "yes" ? true : v === "no" ? false : null);
const orNull = (v: string | undefined) => (v ? v : null);

/** Every answer field the Life forms send, read the same way by the question steps and the whole card. */
function answersOf(d: FormData) {
  const hours = str(d, "hours")?.trim(), money = str(d, "money")?.trim();
  return {
    lookingFor: d.getAll("lookingFor").map(String), introTo: str(d, "introTo"),
    building: str(d, "building"), joinSomething: str(d, "joinSomething") === "on",
    offer: str(d, "offer"),
    hours: hours ? Number(hours) : null, from: orNull(str(d, "from")), moneyMinor: money ? toMinor(money)?.toString() ?? "x" : null, currency: str(d, "currency") || undefined, wouldMove: tri(str(d, "wouldMove")),
    pace: orNull(str(d, "pace")), risk: orNull(str(d, "risk")), setting: orNull(str(d, "setting")), roles: d.getAll("roles").map(String),
    hobbies: listFrom(str(d, "hobbies")), causes: listFrom(str(d, "causes")), sports: listFrom(str(d, "sports")), places: listFrom(str(d, "places")),
  };
}

export async function answerLifeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return answerLife({ question: str(d, "question"), skip: str(d, "skip") === "yes", ...(str(d, "skip") === "yes" ? {} : answersOf(d)) }); }
export async function saveLifeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d);
  const shown = Object.fromEntries(LIFE_LINE_KEYS.flatMap((k) => (str(d, `shown.${k}`) ? [[k, str(d, `shown.${k}`)]] : [])));
  // past investments typed one per line: "Name, year, a note"
  const investments = (str(d, "investments") ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [name, year, ...note] = l.split(",").map((x) => x.trim()); return { name: name ?? "", year: year && /^\d{4}$/.test(year) ? Number(year) : null, note: note.join(", ") || null }; });
  return saveLife({ line: str(d, "line"), ...answersOf(d), cofounding: str(d, "cofounding") === "on", investments, shown });
}
export async function draftLifeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return draftLife({}); }
export async function setCofoundingAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setCofounding({ on: str(d, "on") === "on" }); }
export async function postLifeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); const o = await postSocialCard({ post: str(d, "post") === "yes" }); return o.ok ? { ...o, href: "/life" } : o; }
export async function askIntroAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return askIntro({ personId: str(d, "personId"), note: str(d, "note") || undefined }); }

export async function setWorkCardAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return setWorkCard({ shown: Object.fromEntries(WORK_LINE_KEYS.flatMap((k) => (str(d, `shown.${k}`) ? [[k, str(d, `shown.${k}`)]] : []))) }); }
export async function addOfferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return addOffer({ title: str(d, "title"), price: str(d, "price"), currency: str(d, "currency"), unit: str(d, "unit") }); }
export async function removeOfferAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); return removeOffer({ offerId: str(d, "offerId") }); }
