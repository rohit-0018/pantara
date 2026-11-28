"use client";
// A visual piece as a workspace (client feedback 2026-11-08): the logo in three versions, an edit of its name and colours, and its files.
// The three versions sit alike on one stage, each on its own ground (call 2026-11-26, 19:18: "needs to get cleaned on black and white, on
// dark"); the colours are large chips with any colour behind a "+" (ColourPick); no word of a price it does not charge (18:40).
// Every preview is an <img> of a data URL from the kept, sanitised SVG; edits are string edits on it, and the server redraws and sanitises again.
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Outcome } from "@/core/act";
import { Button } from "@/ui/prim";
import { useFormCompany } from "@/ui/FormCompany";
import { editAiWorkAction } from "@/app/_actions/studio-ai";
import { recolour, setText, textOf, coloursOf, blackWhite, onDark, svgUrl } from "../svg-edit";
import { send, download, fileName } from "./ai-send";
import { ColourPick } from "./ColourPick";

type Meta = { name: string; working: boolean; tagline?: string | null; palette: { name: string; hex: string }[]; type?: { heading: string; body: string } | null; concepts?: string[] } | null;
const TABS = [{ id: "colour", label: "Colour" }, { id: "bw", label: "Black & white" }, { id: "dark", label: "On dark" }] as const;
type Tab = (typeof TABS)[number]["id"];
/** each version's own ground behind the drawing, the one svg-edit paints (blackWhite, onDark), so a drawing with no ground of its own still
 *  reads: white marks never sit on the page's light ground */
export const GROUND: Record<Tab, string> = { colour: "#ffffff", bw: "#ffffff", dark: "#16121a" };

/** The size a drawing is shown at: its own shape, at most 380 wide and 340 high. */
export function shownSize(svg: string): { w: number; h: number } {
  const { w, h } = sizeOf(svg);
  const k = Math.min(380 / w, 340 / h);
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

/** The drawing's size from its viewBox (or width/height), for a PNG at 1x or 2x. */
function sizeOf(svg: string): { w: number; h: number } {
  const vb = /viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(svg);
  const w = Number(vb?.[1] ?? /\bwidth="([\d.]+)"/.exec(svg)?.[1] ?? 512), h = Number(vb?.[2] ?? /\bheight="([\d.]+)"/.exec(svg)?.[1] ?? 512);
  const k = Math.max(w, h) < 256 ? 512 / Math.max(w, h) : 1; // a tiny viewBox is drawn at a usable size
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

function png(svg: string, scale: number, name: string) {
  const { w, h } = sizeOf(svg);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = w * scale; c.height = h * scale;
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (b) download(name, b); }, "image/png");
  };
  img.src = svgUrl(svg);
}

export function AiDrawing({ workId, title, svg, meta, can, price = 0 }: { workId: string; title: string; svg: string; meta: Meta; can: boolean; /** credits a redraw costs (EDIT_KIND); none said when 0 */ price?: number }) {
  const router = useRouter();
  const as = useFormCompany();
  const [tab, setTab] = useState<Tab>("colour");
  const startName = meta?.name ?? textOf(svg, "name") ?? "";
  const startTag = meta?.tagline ?? textOf(svg, "tagline") ?? "";
  const [name, setName] = useState(startName);
  const [tagline, setTagline] = useState(startTag);
  const swatches = useMemo(() => (meta?.palette.length ? meta.palette : coloursOf(svg).slice(0, 8).map((hex, i) => ({ name: `Colour ${i + 1}`, hex }))), [meta, svg]);
  const [colours, setColours] = useState<Record<string, string>>({});
  const [said, setSaid] = useState<Outcome | null>(null);
  const [pending, start] = useTransition();

  const edited = useMemo(() => {
    let s = recolour(svg, colours);
    if (name.trim() && name !== startName) s = setText(s, "name", name.trim());
    if (tagline !== startTag) s = setText(s, "tagline", tagline.trim());
    return s;
  }, [svg, colours, name, tagline, startName, startTag]);
  const shown = tab === "bw" ? blackWhite(edited) : tab === "dark" ? onDark(edited) : edited;
  const changed = edited !== svg;
  const base = fileName(name || title, "x").slice(0, -2);
  const size = shownSize(svg);

  const save = () => start(async () => {
    const recolourPairs = Object.entries(colours).filter(([a, b]) => a !== b).map(([a, b]) => `${a}>${b}`);
    const out = await send(editAiWorkAction, { workId, ...(name.trim() !== startName ? { name: name.trim() } : {}), ...(tagline.trim() !== startTag ? { tagline: tagline.trim() } : {}), recolour: recolourPairs }, as);
    setSaid(out);
    if (out.ok && out.href) router.push(out.href);
  });

  const pick = (concept: number) => start(async () => {
    const out = await send(editAiWorkAction, { workId, concept: String(concept) }, as);
    setSaid(out);
    if (out.ok && out.href) router.push(out.href);
  });

  return (
    <section aria-label="The drawing" className="grid gap-4 md:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid gap-3 content-start">
        <div role="tablist" aria-label="Version" className="inline-flex gap-1 rounded-full bg-sunk p-1 justify-self-start">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`min-h-8 px-3.5 rounded-full text-[13px] font-semibold transition-colors motion-reduce:transition-none ${tab === t.id ? "bg-surface text-ink" : "text-ink-2 hover:text-ink"}`}>{t.label}</button>
          ))}
        </div>
        {/* one stage for the three versions: the same ground around, the same tile, the same padding; the tile takes the version's own ground
            and rounds the drawing's corners itself, so nothing is cut at an edge and a dark version is not a dark box inside a darker one */}
        <figure role="tabpanel" aria-label={TABS.find((t) => t.id === tab)!.label} className="rounded-[24px] bg-sunk p-5 sm:p-10 grid place-items-center min-h-[300px] sm:min-h-[380px]">
          <span className="block max-w-full rounded-[16px] overflow-hidden shadow-[0_18px_40px_-22px_rgba(27,20,32,.55),0_0_0_1px_rgba(27,20,32,.08)]" style={{ background: GROUND[tab] }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing: next/image cannot take it, and an <img> runs no script */}
            <img key={tab} src={svgUrl(shown)} alt={`${name || title}, ${TABS.find((t) => t.id === tab)!.label.toLowerCase()} version`} className="arrive block max-w-full h-auto" width={size.w} height={size.h} style={{ "--rise": "6px" } as React.CSSProperties} />
          </span>
        </figure>
        <div className="flex flex-wrap gap-2" aria-label="Downloads">
          <Button type="button" size="sm" tone="dark" onClick={() => download(`${base}.svg`, new Blob([shown], { type: "image/svg+xml" }))}>Download SVG</Button>
          <Button type="button" size="sm" tone="line" onClick={() => png(shown, 1, `${base}.png`)}>PNG</Button>
          <Button type="button" size="sm" tone="line" onClick={() => png(shown, 2, `${base}@2x.png`)}>PNG 2x</Button>
        </div>
        {meta?.concepts && meta.concepts.length > 0 && (
          <div className="grid gap-2" aria-label="Other directions">
            <b className="text-[12.5px] font-semibold text-ink-2">Other directions</b>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {meta.concepts.map((c, i) => (
                <li key={i} className="grid gap-1.5 rounded-[16px] border border-line bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of a sanitised drawing, as above */}
                  <img src={svgUrl(c)} alt={`Direction ${i + 2}`} className="w-full h-24 object-contain" width={160} height={96} />
                  {can && <Button type="button" size="sm" tone="line" disabled={pending} onClick={() => pick(i)}>Use this</Button>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-[12px] text-ink-2">Downloads are the version shown.{changed ? " Unsaved edits are in them." : ""}</p>
      </div>

      <div className="rounded-[20px] bg-surface p-5 grid gap-4 content-start" id="edit">
        <h2 className="font-display font-[800] text-[18px] tracking-[-0.025em] text-ink">Edit</h2>
        <label className="grid gap-1 text-[13px]">
          <span className="text-ink-2">Name{meta?.working && name === startName ? " · a working name" : ""}</span>
          <input id="edit-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className="min-h-10 rounded-[12px] border border-line bg-paper px-3 text-[15px] text-ink focus-visible:outline-2 focus-visible:outline-brand" />
        </label>
        <label className="grid gap-1 text-[13px]">
          <span className="text-ink-2">Tagline{startTag ? "" : " · none yet"}</span>
          <input value={tagline} maxLength={120} onChange={(e) => setTagline(e.target.value)} className="min-h-10 rounded-[12px] border border-line bg-paper px-3 text-[14px] text-ink focus-visible:outline-2 focus-visible:outline-brand" />
        </label>
        {swatches.length > 0 && <ColourPick swatches={swatches} colours={colours} onChange={(from, to) => setColours((m) => { const n = { ...m }; if (to === null || to === from.toLowerCase()) delete n[from]; else n[from] = to; return n; })} />}
        {meta?.type && <p className="text-[12px] text-ink-2">Type: <b className="text-ink">{meta.type.heading}</b> for headings, <b className="text-ink">{meta.type.body}</b> for text.</p>}
        {can ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" tone="brand" onClick={save} aria-disabled={!changed || pending || undefined} disabled={!changed || pending}>{pending ? "Saving…" : `Save as a new version${price ? ` · ${price} credit${price === 1 ? "" : "s"}` : ""}`}</Button>
            {changed && <Button type="button" size="sm" tone="quiet" onClick={() => { setName(startName); setTagline(startTag); setColours({}); }}>Undo edits</Button>}
          </div>
        ) : <p className="text-[12px] text-ink-2">You can try edits here; saving them is for an owner or a manager.</p>}
        <span aria-live="polite">{said && !said.ok && <span role="alert" className="text-[13px] text-disputed-deep">{said.says}</span>}</span>
      </div>
    </section>
  );
}
