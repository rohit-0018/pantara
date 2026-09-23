/* ─── ROUND 25 · J1 · WHAT STOOD IN FOR THE DATABASE, SAID ON SCREEN ────────

   ⛔ **`BRIEF-25` J1: "every surface that falls back to the fixture when the
   database read fails SAYS SO ON SCREEN, naming what it fell back from."**
   *This build's own words, written three times and enforced nowhere: a silent
   fallback is a bug with a press release.*

   ⛔ **IT RENDERS NOTHING WHEN NOTHING FELL BACK, AND THAT IS THE WHOLE POINT.**
   *A permanent "reading from the record" badge would be the `ROUND-15` fault —
   a ground on every member of a set — and it would stop being read inside a
   week.* **The absence is the data.**

   ⚑ **AND IT NAMES THE SOURCE, NOT "AN ERROR".** *"The jobs overlay could not be
   read" tells a member which half of the page is the generated record; "something
   went wrong" tells them to stop trusting all of it.*

   MOTION: none, deliberately. `STILL.md` — a failure state that animates is a
   failure state asking to be admired.                                        */
import { fellBack } from "@/lib/db/reached";

const SAYS: Record<string, string> = {
  jobs: "the jobs a member has moved",
  members: "members who joined at the door",
  templates: "the template library",
  posts: "the Wire's own posts",
  rooms: "the rooms and what was said in them",
  cuts: "the conversation behind a cut",
  "the session": "who you are signed in as",
  "the database": "the database itself",
};

export function FellBack() {
  const fell = fellBack();
  if (!fell.length) return null;
  return (
    <aside className="fb" role="status" data-fell-back={fell.length}>
      <b className="fig">reading the generated record</b>
      <span>
        {fell.length === 1
          ? <>The database could not be reached for <b>{SAYS[fell[0].source] ?? fell[0].source}</b>, so what is below is the generated record and not what has happened.</>
          : <>The database could not be reached for {fell.length} things — {fell.map((f) => SAYS[f.source] ?? f.source).join(" · ")} — so what is below is the generated record and not what has happened.</>}
      </span>
      {/* ⛔ THE REASON, IN THE DATABASE'S OWN WORDS. *A member cannot act on it
          and the person who can is reading the same screen* — and `ROUND-23`
          spent three dev-server restarts on a fault whose message existed and
          was thrown away. */}
      <i className="fig">{fell.map((f) => f.why).join(" · ")}</i>
    </aside>
  );
}
