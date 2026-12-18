"use client";
// A finished piece read in place (client calls 2026-11-24, 01:43:19, and 2026-11-26, 20:19: "if you click on it, you can expand it and
// it will show you what got done, i.e. the image. Same with websites"): the words, the drawing, the picture or the page in a sandbox,
// with its file to keep. Pantara AI's results list and a brick's details on the map both open it.
import { Mark } from "@/ui/Mark";
import { Learned } from "@/modules/studio/ui/Learned";
import { Prose } from "@/modules/assistant/ui/Prose";
import { svgUrl } from "@/modules/studio/svg-edit";
import { STUDIO_SAY } from "@/modules/agent/ui/AskAbout";
import { useWorkLive } from "@/modules/agent/ui/useWorkLive";
import { draftNote } from "@/core/engine/draft-note";
import { SITE_SANDBOX } from "@/core/engine/sandbox";
import { postsOf } from "@/core/engine/posts";
import { ReadyToPost } from "@/modules/studio/ui/ReadyToPost";

const pill = "tap-44 inline-flex items-center h-8 px-3 rounded-full border text-[12.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const ghost = `${pill} border-line bg-surface hover:border-ink/30`;
/** its own fill, never laid over ghost's: both backgrounds in one list let the surface win, dark on dark (live check 2026-12-17) */
const solid = `${pill} border-ink bg-ink text-paper hover:opacity-90`;

export function WorkResult({ workId, title, tall = 420, change = true }: { workId: string; title: string; /** the most the piece takes before it scrolls */ tall?: number; /** "Change it" hands the ask to the Studio */ change?: boolean }) {
  const { w, gone } = useWorkLive(workId, true);
  if (gone) return <p className="text-[13px] text-ink-2">This piece can no longer be read here.</p>;
  if (!w || w.state !== "done") return <p className="text-[12.5px] text-ink-3 inline-flex items-center gap-2"><Mark size={14} className="mark-think" />Opening…</p>;
  return (
    <div className="grid gap-2.5 tab-in min-w-0">
      <div className="overflow-auto rounded-[14px] border border-line bg-paper" style={{ maxHeight: tall }}>
        {w.form === "text" && w.excerpt && <div className="p-4 text-[14px] leading-[1.65] text-ink break-words"><Prose text={w.excerpt} /></div>}
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, as the chat shows it */}
        {w.form === "visual" && w.svg && <img src={svgUrl(w.svg)} alt={title} className="block w-full h-auto bg-white p-4" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- the company's own stored picture, served at /f/ */}
        {w.form === "picture" && w.preview && <img src={w.preview} alt={title} className="block w-full h-auto" />}
        {w.form === "site" && w.preview && <iframe sandbox={SITE_SANDBOX} src={w.preview} title={`Website: ${title}`} referrerPolicy="no-referrer" className="block w-full bg-white" style={{ height: tall }} />}
      </div>
      {w.form === "text" && <ReadyToPost posts={postsOf(w.excerpt)} />}
      {draftNote(w.form) && <p className="text-[12px] text-ink-2 leading-[1.45]">{draftNote(w.form)}</p>}
      <Learned asks={w.learned ?? []} />
      <div className="flex flex-wrap gap-2">
        <a href={w.download} download className={solid}>{w.file ? `Download .${w.file}` : "Download"}</a>
        {change && <button type="button" className={ghost} onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: `Change "${title}": ` }))}>Change it</button>}
      </div>
    </div>
  );
}
