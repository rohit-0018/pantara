"use client";
// A card's moving picture: one of ten React Bits backgrounds (src/ui/reactbits), each in its own colour (CARD_BGS), left to loop on its
// own like a GIF: no hover, no click, nothing follows the pointer. The default (no card_bg) draws nothing here: its card is the field's
// still gradient. Each picture is a WebGL canvas and a browser keeps only about sixteen alive, so a card's canvas exists only while the
// card is on or next to the screen and is dropped (its context freed) when it leaves; each picture's code loads the first time one is
// shown. Until it starts the card shows the template's gradient (cardGround), so nothing jumps; under reduced motion the pictures hold
// a still frame (they read the setting themselves).
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cardBgOf, type CardBg } from ".";

const Particles = dynamic(() => import("@/ui/reactbits/Particles"), { ssr: false });
const Silk = dynamic(() => import("@/ui/reactbits/Silk"), { ssr: false });
const Aurora = dynamic(() => import("@/ui/reactbits/Aurora"), { ssr: false });
const Threads = dynamic(() => import("@/ui/reactbits/Threads"), { ssr: false });
const LightRays = dynamic(() => import("@/ui/reactbits/LightRays"), { ssr: false });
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

// Every look, by name, in its template's tones; every pointer and click effect off, every intro off (a card fades in instead).
const LOOKS: Record<CardBg["look"], (t: Tones, dpr: number) => React.ReactNode> = {
  Particles: (t, dpr) => <Particles particleColors={[t.pale, t.light, "#ffffff"]} particleCount={240} particleSpread={9} cameraDistance={15} speed={0.08} particleBaseSize={240} sizeRandomness={1.4} glow={1} twinkle={0.4} depthOfField={1} drift="up" driftSpeed={0.22} moveParticlesOnHover={false} clickBurst={false} intro={false} pixelRatio={dpr} />,
  Silk: (t, dpr) => <Silk color={mix(t.solid, t.deep, 0.4)} sheenColor={t.pale} speed={2.4} scale={1.1} noiseIntensity={1.1} sheen={0.55} glow={0.35} mouseInteraction={false} clickRipple={false} intro={false} dpr={dpr} />,
  Aurora: (t, dpr) => <Aurora colorStops={[t.solid, t.light, t.solid, mix(t.solid, "#ffffff", 0.3)]} layers={2} amplitude={1.8} scale={1.8} height={0.5} blend={0.22} glow={0.35} brightness={0.85} speed={0.5} mouseInteraction={false} intro={false} dpr={dpr} />,
  Threads: (t) => <Threads color={t.pale} accentColor={t.solid} lineCount={60} amplitude={1.3} distance={0.3} speed={0.35} enableMouseInteraction={false} />,
  Rays: (t, dpr) => <LightRays raysOrigin="top-center" raysColor={t.pale} raysSpeed={0.8} lightSpread={0.55} rayLength={3} raySharpness={0.6} glow={0.8} haze={0.18} intensity={1.8} followMouse={false} cursorShadow={false} clickPulse={false} intro={false} maxDevicePixelRatio={dpr} />,
  Topography: (t, dpr) => <Topography color={t.light} lineCount={22} speed={0.2} mouseInteraction={false} clickEffect="none" intro={false} dpr={dpr} />,
  Lightfall: (t, dpr) => <Lightfall colors={[t.pale, "#ffffff"]} backgroundColor={t.deep} speed={0.25} mouseInteraction={false} holdToWarp={false} intro={false} dpr={dpr} />,
  FloatingLines: (t, dpr) => <FloatingLines linesGradient={[t.solid, t.pale]} interactive={false} parallax={false} clickSwirl={false} intro={false} dpr={dpr} />,
  GhostFibers: (t, dpr) => <GhostFibers glowColor={t.light} mouseInteraction={false} hoverEffect="none" pulseOnClick={false} intro={false} dpr={dpr} />,
  LiquidChrome: (t, dpr) => <LiquidChrome color={t.light} speed={0.15} interactive={false} intro={false} maxDevicePixelRatio={dpr} />,
};

function Picture({ bg }: { bg: CardBg }) {
  // a card is small and sits under a fade: past 1.5 device pixels the GPU works for nothing
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  return LOOKS[bg.look]({ solid: bg.solid, deep: bg.deep, light: mix(bg.solid, "#ffffff", 0.5), pale: mix(bg.solid, "#ffffff", 0.78) }, dpr);
}

/** `kind` is the job's card_bg: 1–10 moves, anything else (the default) draws nothing */
export function CardMotion({ kind }: { kind: number | string | null | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const bg = cardBgOf(kind);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // a small margin: the grid shows up to a dozen cards and each live one holds a WebGL context
    const io = new IntersectionObserver(([e]) => setNear(!!e?.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [bg]);
  if (!bg) return null;
  return (
    // the picture thins out toward the foot, so the title and the price stand on the plain gradient in either theme (the light theme
    // has no dark fade under them)
    <div ref={box} aria-hidden data-card-look={bg.look} className="absolute inset-0 pointer-events-none" style={{ maskImage: FOOT, WebkitMaskImage: FOOT }}>
      {near && (
        <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease: "easeOut" }}>
          <Picture bg={bg} />
        </motion.div>
      )}
    </div>
  );
}
