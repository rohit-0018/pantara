/* ─── ROUND 15 · §M8 · EXTERNAL CALENDARS, READ AND WRITTEN ──────────────────

   `SPEC.md` The Workroom §12: *"Busy time is imported from Google, Microsoft
   and Apple calendars so a proposed slot can be tested against commitments
   elsewhere, and an accepted call is written back to the member's calendar."*

   ⛔ WHAT WAS THERE: three chips reading Google, Microsoft, Apple, and under
   them the objective's own sentence — *"Busy time is imported; an accepted call
   is written back."* The seventh time this round a spec line has been found
   rendered as body text and counted as the feature. The manifest was at least
   honest about it: *"no integration exists."*

   ⛔ AND THE OBVIOUS READING OF THE OBJECTIVE IS THE ONE THAT CANNOT BE BUILT
   HERE, WHICH IS WHY IT NEVER WAS. Three OAuth integrations need a server to
   hold three sets of tokens, and this build has no server — `ExportSubgraph`
   already recorded the rule: an export that round-tripped would be a lie about
   where the data lives.

   ⚑ SO IT IS BUILT ON THE THING ALL THREE PROVIDERS ACTUALLY AGREE ON. Google
   Calendar, Outlook and Apple Calendar all EXPORT `.ics` and all three IMPORT
   it; RFC 5545 is the interchange format the sentence is really about. A member
   exports their calendar, drops the file in, and their busy time is read —
   really read, really parsed — and every proposed slot is tested against it.
   An accepted call is written back as a `.ics` their calendar opens.

   That is both halves of the objective, working, with no token anywhere. It is
   also the version a member can use on a machine that has never seen this
   product, which the OAuth version is not.

   ⛔ AND THE PARSER IS DELIBERATELY SMALL AND SAYS SO. It reads `DTSTART`,
   `DTEND` and `SUMMARY` out of `VEVENT` blocks, unfolds continued lines, and
   handles the three time forms the three exporters actually write. It does not
   expand `RRULE`. A recurring event is therefore read as its first instance
   only, and the surface states that rather than quietly under-reporting
   somebody's week — which is the failure mode that matters here, since an
   unreported commitment is a clash nobody was warned about. */

export interface Busy { start: number; end: number; summary: string; recurs: boolean }

/** RFC 5545 folds long lines with a CRLF and a leading space or tab. */
function unfold(text: string): string[] {
  return text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

/* ⛔ THREE TIME FORMS, AND ALL THREE ARE IN THE WILD.
     20260921T090000Z   UTC, which is what Google writes
     20260921T090000    floating or zoned, which is what Outlook writes with a
                        TZID parameter this parser reads as local
     20260921          a date, which is an all-day event                       */
function stamp(v: string, dateOnly: boolean): number | null {
  const m = v.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (dateOnly || !h) return new Date(Number(y), Number(mo) - 1, Number(d)).getTime();
  const args = [Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)] as const;
  return z ? Date.UTC(...args) : new Date(...args).getTime();
}

/** Every busy block in an `.ics` file. */
export function readICS(text: string): Busy[] {
  const out: Busy[] = [];
  let cur: Partial<Busy> | null = null;
  for (const raw of unfold(text)) {
    const line = raw.trim();
    if (line === "BEGIN:VEVENT") { cur = { summary: "", recurs: false }; continue; }
    if (line === "END:VEVENT") {
      if (cur?.start) {
        /* a VEVENT with no DTEND is a point in time; give it the RFC's default
           of the same instant so it can still be compared */
        out.push({ start: cur.start, end: cur.end ?? cur.start, summary: cur.summary || "Busy", recurs: !!cur.recurs });
      }
      cur = null; continue;
    }
    if (!cur) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const name = line.slice(0, i);
    const value = line.slice(i + 1);
    const key = name.split(";")[0].toUpperCase();
    const dateOnly = /VALUE=DATE(?!-TIME)/i.test(name);
    if (key === "DTSTART") cur.start = stamp(value, dateOnly) ?? undefined;
    else if (key === "DTEND") cur.end = stamp(value, dateOnly) ?? undefined;
    else if (key === "SUMMARY") cur.summary = value.replace(/\\,/g, ",").replace(/\\n/gi, " ").trim();
    else if (key === "RRULE") cur.recurs = true;
  }
  return out.sort((a, z) => a.start - z.start);
}

/** ⛔ A CLASH IS AN OVERLAP, NOT A SHARED DAY. Touching ends do not clash: a
    call at 10:00 after a meeting ending at 10:00 is a tight morning, and
    warning about it would teach a member to stop reading the warnings. */
export function clashes(busy: Busy[], start: number, end: number): Busy[] {
  return busy.filter((b) => b.start < end && b.end > start);
}

/* ── Writing back ────────────────────────────────────────────────────────── */

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
};

/** ⛔ FOLDED AT 75 OCTETS, WHICH IS THE SPEC AND NOT A PREFERENCE. An unfolded
    long SUMMARY is the single most common reason an `.ics` fails to import,
    and it fails by being silently skipped. */
function fold(line: string): string {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  for (let i = 75; i < line.length; i += 74) parts.push(" " + line.slice(i, i + 74));
  return parts.join("\r\n");
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export interface CallEvent {
  uid: string; start: number; end: number; summary: string; description: string; url: string;
}

export function writeICS(ev: CallEvent, now: number): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Pantara//Workroom//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.uid}@pantara`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(ev.start)}`,
    `DTEND:${utc(ev.end)}`,
    `SUMMARY:${esc(ev.summary)}`,
    `DESCRIPTION:${esc(ev.description)}`,
    `URL:${ev.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  /* CRLF throughout, which RFC 5545 requires and Outlook enforces */
  return lines.map(fold).join("\r\n") + "\r\n";
}
