"use client";
// A card's picture: one of eight React Bits backgrounds (src/ui/reactbits) drawn live in its own colour, a looping video, or a photo
// (CARD_BGS). Nothing follows the pointer and nothing is clickable: the pictures loop on their own like a GIF. The default (no
// card_bg) draws nothing here: its card is the field's still gradient.
// When it plays: on a card (`play="near"`) only while the card is on or next to the screen, the canvas or video dropped when it leaves
// (a browser keeps about sixteen WebGL contexts, and a video off screen is wasted bandwidth); in the picker (`play="hover"`) only the
// swatch under the pointer or the one picked, the rest showing their still (cardThumb). Each shader's code loads the first time one is
// shown. Under reduced motion a video shows its poster and the shaders hold a still frame (they read the setting themselves).
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cardBgOf, type CardBg, type ShaderLook } from ".";

const Particles = dynamic(() => import("@/ui/reactbits/Particles"), { ssr: false });
const Silk = dynamic(() => import("@/ui/reactbits/Silk"), { ssr: false });
const Threads = dynamic(() => import("@/ui/reactbits/Threads"), { ssr: false });
const Topography = dynamic(() => import("@/ui/reactbits/Topography"), { ssr: false });
const Lightfall = dynamic(() => import("@/ui/reactbits/Lightfall"), { ssr: false });
const FloatingLines = dynamic(() => import("@/ui/reactbits/FloatingLines"), { ssr: false });
const GhostFibers = dynamic(() => import("@/ui/reactbits/GhostFibers"), { ssr: false });
const LiquidChrome = dynamic(() => import("@/ui/reactbits/LiquidChrome"), { ssr: false });

type Tones = { solid: string; deep: string; light: string; pale: string };

const FOOT = "linear-gradient(180deg, #000 0%, #000 46%, transparent 90%)";

/** a over b, t of the way toward b (hex in, hex out): the pictures parse colours themselves and not all of them read color-mix() */
function mix(a: string, b: string, t: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

// Every shader, by look, in its template's tones; every pointer and click effect off, every intro off (a card fades in instead).
const LOOKS: Record<ShaderLook, (t: Tones, dpr: number) => React.ReactNode> = {
  Particles: (t, dpr) => <Particles particleColors={[t.pale, t.light, "#ffffff"]} particleCount={240} particleSpread={9} cameraDistance={15} speed={0.08} particleBaseSize={240} sizeRandomness={1.4} glow={1} twinkle={0.4} depthOfField={1} drift="up" driftSpeed={0.22} moveParticlesOnHover={false} clickBurst={false} intro={false} pixelRatio={dpr} />,
  Silk: (t, dpr) => <Silk color={mix(t.solid, t.deep, 0.4)} sheenColor={t.pale} speed={2.4} scale={1.1} noiseIntensity={1.1} sheen={0.55} glow={0.35} mouseInteraction={false} clickRipple={false} intro={false} dpr={dpr} />,
  Threads: (t) => <Threads color={t.pale} accentColor={t.solid} lineCount={60} amplitude={1.3} distance={0.3} speed={0.35} enableMouseInteraction={false} />,
  Topography: (t, dpr) => <Topography color={t.light} lineCount={22} speed={0.2} mouseInteraction={false} clickEffect="none" intro={false} dpr={dpr} />,
  Lightfall: (t, dpr) => <Lightfall colors={[t.pale, "#ffffff"]} backgroundColor={t.deep} speed={0.25} mouseInteraction={false} holdToWarp={false} intro={false} dpr={dpr} />,
  FloatingLines: (t, dpr) => <FloatingLines linesGradient={[t.solid, t.pale]} interactive={false} parallax={false} clickSwirl={false} intro={false} dpr={dpr} />,
  GhostFibers: (t, dpr) => <GhostFibers glowColor={t.light} mouseInteraction={false} hoverEffect="none" pulseOnClick={false} intro={false} dpr={dpr} />,
  LiquidChrome: (t, dpr) => <LiquidChrome color={t.light} speed={0.15} interactive={false} intro={false} maxDevicePixelRatio={dpr} />,
};

function Picture({ bg, still }: { bg: CardBg; still: boolean }) {
  if (bg.kind === "photo") return <Image src={bg.src} alt="" fill sizes="(max-width: 640px) 100vw, 640px" className="object-cover" />;
  if (bg.kind === "video") {
    // eslint-disable-next-line @next/next/no-img-element -- a poster frame from public/, already sized; no optimiser round trip for a still
    return still ? <img src={bg.poster} alt="" className="absolute inset-0 w-full h-full object-cover" />
      : <video src={bg.src} poster={bg.poster} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover" />;
  }
  // a card is small and sits under a fade: past 1.5 device pixels the GPU works for nothing
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  return LOOKS[bg.look]({ solid: bg.solid, deep: bg.deep, light: mix(bg.solid, "#ffffff", 0.5), pale: mix(bg.solid, "#ffffff", 0.78) }, dpr);
}

/** `kind` is the job's card_bg: 1–20 draws, anything else (the default) draws nothing. `play`: "near" on a card, "hover" in the picker.
 *  `foot`: thin the picture toward the bottom (a card's title sits there; a swatch has none). */
export function CardMotion({ kind, play = "near", foot = true }: { kind: number | string | null | undefined; play?: "near" | "hover"; foot?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const still = useReducedMotion() ?? false;
  const bg = cardBgOf(kind);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (play === "near") {
      // a small margin: the grid shows up to a dozen cards and each live one holds a WebGL context or a playing video
      const io = new IntersectionObserver(([e]) => setLive(!!e?.isIntersecting), { rootMargin: "80px 0px" });
      io.observe(el);
      return () => io.disconnect();
    }
    // the picker: live while the pointer or the keyboard is on this swatch, or while its radio is the one picked
    const label = el.closest("label"), radio = label?.querySelector<HTMLInputElement>("input[type=radio]"), group = label?.closest("fieldset");
    if (!label || !radio) return;
    let over = false;
    const sync = () => setLive(over || radio.checked);
    const on = () => { over = true; sync(); }, off = () => { over = false; sync(); };
    label.addEventListener("pointerenter", on); label.addEventListener("pointerleave", off);
    label.addEventListener("focusin", on); label.addEventListener("focusout", off);
    group?.addEventListener("change", sync);
    sync();
    return () => {
      label.removeEventListener("pointerenter", on); label.removeEventListener("pointerleave", off);
      label.removeEventListener("focusin", on); label.removeEventListener("focusout", off);
      group?.removeEventListener("change", sync);
    };
  }, [bg, play]);
  if (!bg) return null;
  // in the picker a photo never changes, so its still (cardThumb, under this) is all it needs
  const draw = live && !(play === "hover" && bg.kind === "photo");
  return (
    <div ref={box} aria-hidden data-card-look={bg.kind === "shader" ? bg.look : bg.name} className="absolute inset-0 pointer-events-none"
      style={foot ? { maskImage: FOOT, WebkitMaskImage: FOOT } : undefined}>
      {draw && (
        <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: play === "hover" ? 0.3 : 0.9, ease: "easeOut" }}>
          <Picture bg={bg} still={still} />
        </motion.div>
      )}
    </div>
  );
}
