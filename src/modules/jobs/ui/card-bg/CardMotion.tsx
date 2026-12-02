"use client";
// A card's picture: one of twelve moving backgrounds (six from React Bits, src/ui/reactbits; six of our own, ui/fx/CardShaders) drawn live
// in its own colour, a looping video, a GIF (GIPHY's video of it, played as a video is), or a photo
// (CARD_BGS). Nothing follows the pointer and nothing is clickable: the pictures loop on their own like a GIF. The default (no
// card_bg) and the Standard designs draw nothing here: the default's card is the field's still gradient, a Standard design's is its
// gradient with its figure standing on it (cardGround).
// What shows when (2026-11-16, measured on the live Market: cards sat blank, then faded in late, because a shader compiling on the
// card beside them held the main thread for up to a second): every card paints its still (960×768) at once, in the server's HTML, and the
// picture fades in over it when ready (a photo is 3840×3072, served by next/image at the size the card is drawn, quality 90).
// - a photo is always rendered, through next/image with the browser's own lazy loading: it arrives before the card is reached and stays
// - a video is mounted the first time its card comes near and is never dropped: it plays while near and pauses when not, so scrolling
//   back never downloads it again
// - a shader waits until its card has rested in view (200 ms, then the browser's next idle moment), so a flick past compiles nothing and
//   the photos and videos around it never wait on it; it is dropped only well past the screen (a browser keeps about sixteen WebGL
//   contexts), so scrolling back and forth does not compile it again
// - a GIF is a video here: mounted when near, kept, playing while near
// - in the picker (`play="hover"`) only the swatch under the pointer and the one picked move; a photo swatch is its still
// - under reduced motion nothing moves: a video or GIF shows its poster, a shader its still; where WebGL is drawn by the CPU, a shader its still
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cardBgOf, type CardBg, type ShaderLook } from ".";

const Silk = dynamic(() => import("@/ui/reactbits/Silk"), { ssr: false });
const Threads = dynamic(() => import("@/ui/reactbits/Threads"), { ssr: false });
const Lightfall = dynamic(() => import("@/ui/reactbits/Lightfall"), { ssr: false });
const FloatingLines = dynamic(() => import("@/ui/reactbits/FloatingLines"), { ssr: false });
const GhostFibers = dynamic(() => import("@/ui/reactbits/GhostFibers"), { ssr: false });
const LiquidChrome = dynamic(() => import("@/ui/reactbits/LiquidChrome"), { ssr: false });
const HoloMosaic = dynamic(() => import("@/ui/reactbits/HoloMosaic"), { ssr: false });
const Ferrofluid = dynamic(() => import("@/ui/reactbits/Ferrofluid"), { ssr: false });
const LightPillar = dynamic(() => import("@/ui/reactbits/LightPillar"), { ssr: false });
const CardShader = dynamic(() => import("@/ui/fx/CardShaders"), { ssr: false });

type Tones = { solid: string; deep: string; light: string; pale: string };

const FOOT = "linear-gradient(180deg, #000 0%, #000 46%, transparent 90%)";
/** a card this close to the screen loads its video, and a shader starts once it is on it */
const NEAR = "200px 0px";
/** a shader is dropped only when its card is this far away, so scrolling back does not compile it again */
const FAR = "600px 0px";

/** WebGL drawn by the CPU (SwiftShader, llvmpipe, Microsoft's basic renderer: acceleration off, a VM, a blocklisted GPU). There a shader
 *  holds the main thread for most of every frame (measured: 16.9 s blocked over one scroll of the feed, against 0.37 s on a real GPU),
 *  so its card keeps its still. Asked once per page. */
let softwareGL: boolean | undefined;
function drawnByCpu(): boolean {
  if (softwareGL !== undefined) return softwareGL;
  try {
    const gl = document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    softwareGL = !gl || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
  } catch { softwareGL = true; }
  return softwareGL;
}

/** a over b, t of the way toward b (hex in, hex out): the pictures parse colours themselves and not all of them read color-mix() */
function mix(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

// Every shader, by look, in its template's tones; every pointer and click effect off, every intro off (a card fades in instead).
const LOOKS: Record<ShaderLook, (t: Tones, dpr: number) => React.ReactNode> = {
  Silk: (t, dpr) => <Silk color={mix(t.solid, t.deep, 0.4)} sheenColor={t.pale} speed={2.4} scale={1.1} noiseIntensity={1.1} sheen={0.55} glow={0.35} mouseInteraction={false} clickRipple={false} intro={false} dpr={dpr} />,
  Threads: (t) => <Threads color={t.pale} accentColor={t.solid} lineCount={60} amplitude={1.3} distance={0.3} speed={0.35} enableMouseInteraction={false} />,
  Lightfall: (t, dpr) => <Lightfall colors={[t.pale, "#ffffff"]} backgroundColor={t.deep} speed={0.25} mouseInteraction={false} holdToWarp={false} intro={false} dpr={dpr} />,
  FloatingLines: (t, dpr) => <FloatingLines linesGradient={[t.solid, t.pale]} interactive={false} parallax={false} clickSwirl={false} intro={false} dpr={dpr} />,
  GhostFibers: (t, dpr) => <GhostFibers glowColor={t.light} mouseInteraction={false} hoverEffect="none" pulseOnClick={false} intro={false} dpr={dpr} />,
  LiquidChrome: (t, dpr) => <LiquidChrome color={t.light} speed={0.15} interactive={false} intro={false} maxDevicePixelRatio={dpr} />,
  Aurora: (t, dpr) => <CardShader name="aurora" solid={t.solid} deep={t.deep} pale={t.pale} dpr={dpr} />,
  Opal: (t, dpr) => <CardShader name="opal" solid={t.solid} deep={t.deep} pale={t.pale} dpr={dpr} />,
  Tide: (t, dpr) => <CardShader name="tide" solid={t.solid} deep={t.deep} pale={t.pale} dpr={dpr} />,
  // Mosaic, Ferrofluid and Light pillar in place of Pearl, Drape and Glass (user 2026-11-28: "replace drape pearl and glass with
  // something better, it needs to be super good, use reactbits"), the first two as glossy as Chrome, which the client likes: chrome
  // tiles turning holographic light over the template's dark ground; black metal rising in spikes and catching the template's light;
  // a column of light twisting from the template's colour into pink
  HoloMosaic: (t, dpr) => <HoloMosaic color={t.deep} metalColor={t.pale} speed={0.4} intro={false} mouseInteraction={false} flipOnClick={false} dpr={dpr} />,
  Ferrofluid: (t, dpr) => <Ferrofluid colors={[t.pale, t.light, "#ffffff"]} speed={0.4} intro={false} mouseInteraction={false} clickPulse={false} dpr={dpr} />,
  LightPillar: (t) => <LightPillar topColor={t.solid} bottomColor="#ff9ffc" rotationSpeed={0.25} intro={false} interactive={false} clickPulse={false} quality="high" />,
};

function Shader({ bg }: { bg: Extract<CardBg, { kind: "shader" }> }) {
  // a card is small and sits under a fade: past 1.5 device pixels the GPU works for nothing
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  return LOOKS[bg.look]({ solid: bg.solid, deep: bg.deep, light: mix(bg.solid, "#ffffff", 0.5), pale: mix(bg.solid, "#ffffff", 0.78) }, dpr);
}

function Photo({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  return <Image src={src} alt="" fill quality={90} sizes="(max-width: 640px) 100vw, 640px" onLoad={() => setReady(true)}
    className={`object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`} />;
}

function Video({ src, playing }: { src: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (playing) v.play().catch(() => {}); // a browser may refuse to autoplay; the still stays and nothing breaks
    else v.pause();
  }, [playing]);
  return <video ref={ref} src={src} muted loop playsInline preload="auto" autoPlay={playing} onLoadedData={() => setReady(true)}
    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`} />;
}

/** `kind` is the job's card_bg: a number CARD_BGS names draws, anything else (the default) draws nothing. `play`: "near" on a card, "hover" in the picker.
 *  `foot`: thin the picture toward the bottom (a card's title sits there; a swatch has none). */
export function CardMotion({ kind, play = "near", foot = true }: { kind: number | string | null | undefined; play?: "near" | "hover"; foot?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const bg = cardBgOf(kind);
  /** near the screen now (or, in the picker, under the pointer or picked) */
  const [near, setNear] = useState(false);
  /** has been near once: a video, once loaded, stays */
  const [seen, setSeen] = useState(false);
  /** the shader's canvas exists */
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || !bg) return;
    // a shader on a CPU-drawn WebGL never starts: its still is a frame of it
    if (bg.kind === "shader" && drawnByCpu()) return;
    if (play === "hover") {
      const label = el.closest("label"), radio = label?.querySelector<HTMLInputElement>("input[type=radio]"), group = label?.closest("fieldset");
      if (!label || !radio) return;
      let over = false;
      const sync = () => { const on = over || radio.checked; setNear(on); setRunning(on); if (on) setSeen(true); };
      const enter = () => { over = true; sync(); }, leave = () => { over = false; sync(); };
      label.addEventListener("pointerenter", enter); label.addEventListener("pointerleave", leave);
      label.addEventListener("focusin", enter); label.addEventListener("focusout", leave);
      group?.addEventListener("change", sync);
      sync();
      return () => {
        label.removeEventListener("pointerenter", enter); label.removeEventListener("pointerleave", leave);
        label.removeEventListener("focusin", enter); label.removeEventListener("focusout", leave);
        group?.removeEventListener("change", sync);
      };
    }
    let rest: ReturnType<typeof setTimeout> | undefined, idle: number | undefined;
    const calm = () => { clearTimeout(rest); if (idle !== undefined) (window.cancelIdleCallback ?? clearTimeout)(idle); };
    const toNear = new IntersectionObserver(([e]) => {
      const on = !!e?.isIntersecting;
      setNear(on);
      if (!on) { calm(); return; }
      setSeen(true);
      if (bg.kind !== "shader") return;
      // a shader starts only once its card has rested on the screen, and then when the browser has a moment
      calm();
      rest = setTimeout(() => { idle = (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1)))(() => setRunning(true), { timeout: 600 }) as number; }, 200);
    }, { rootMargin: NEAR });
    const toFar = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) setRunning(false); }, { rootMargin: FAR });
    toNear.observe(el); toFar.observe(el);
    return () => { calm(); toNear.disconnect(); toFar.disconnect(); };
  }, [bg, play]);

  if (!bg || bg.kind === "figure") return null; // a Standard figure is the ground itself (cardGround): nothing to lay over it
  return (
    // the still paints at once from the server's HTML; the picture fades in over it. The picture thins out toward the foot, so the title
    // and the price stand on the plain gradient in either theme (the light theme has no dark fade under them)
    <div ref={box} aria-hidden data-card-look={bg.kind === "shader" ? bg.look : bg.name} className="absolute inset-0 pointer-events-none"
      style={{ backgroundImage: `url(${bg.sm})`, backgroundSize: "cover", backgroundPosition: "center", ...(foot ? { maskImage: FOOT, WebkitMaskImage: FOOT } : {}) }}>
      {bg.kind === "photo" && play === "near" && <Photo src={bg.src} />}
      {(bg.kind === "video" || bg.kind === "gif") && seen && (reduced
        // eslint-disable-next-line @next/next/no-img-element -- the poster frame from public/, already sized; no optimiser round trip for a still
        ? <img src={bg.poster} alt="" className="absolute inset-0 w-full h-full object-cover" />
        : <Video src={bg.src} playing={near} />)}
      {bg.kind === "shader" && running && !reduced && (
        <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, ease: "easeOut" }}>
          <Shader bg={bg} />
        </motion.div>
      )}
    </div>
  );
}
