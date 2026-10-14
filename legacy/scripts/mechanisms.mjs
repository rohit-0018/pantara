/* ─── ROUND 13 · F1 · THE DISTINCT-MECHANISM REGISTRY ────────────────────────

   ⛔ WHY THIS IS A SCRIPT AND NOT A DOCUMENT.

   `BRIEF-13.md` F1 asks for `MECHANISMS.md` — every mechanism in the product,
   with the tab it is on and the Motion+ example it came from — and it adds the
   rule that makes it worth having: NO MECHANISM MAY BE COUNTED TWICE.
   `AnimateNumber` on twenty tabs is ONE mechanism, not twenty. A hand-written
   register cannot hold that line for a week, because the next person to paste
   `AnimateNumber` into a twenty-first tab does not open it.

   ⛔ AND IT IS THE FIX FOR THE EXACT FAULT THAT OPENED THIS ROUND. `BRIEF-9V`'s
   floor was "three named premium mechanisms per tab" — a COUNT, and a count is
   satisfied by repetition. Twenty-three tabs met it with the same three. This
   counts DISTINCTNESS, so repeating something that is already in the register
   adds nothing to the number, which is the only way a floor can mean what it
   says.

   A MECHANISM here is a WAY OF MOVING, identified by the primitive or the
   animated property it uses — not a file, not a component, not an instance.
   Two components that both spring a number are one mechanism. One component
   that springs a number AND drags AND projects a layout is three.

     node scripts/mechanisms.mjs           # print the register
     node scripts/mechanisms.mjs --write   # regenerate MECHANISMS.md
     node scripts/mechanisms.mjs --gate    # fail under the F5 floor
   ──────────────────────────────────────────────────────────────────────────── */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

/* ── THE FLOOR ───────────────────────────────────────────────────────────────
   `BRIEF-13.md` F5: at least TWENTY-FIVE distinct Motion+ examples resolved and
   in the product when the file closes. Five were in it when the round opened. */
/* ⛔ ROUND 19 · S6 · THE FLOOR IS AIMABLE, so the gate's red can be SEEN.
   `--floor <n>` raises it; `scripts/red.mjs` uses that to prove this gate
   fails, which it had never been made to do. A gate whose red has never been
   printed is a gate whose green nobody has grounds to believe. */
const FLOOR = (() => {
  const i = process.argv.indexOf("--floor");
  return i > -1 ? Number(process.argv[i + 1]) : 25;
})();

/* Each row is one WAY OF MOVING. `re` is how it is recognised in source, `src`
   is the Motion+ example or doc it was resolved from, `plus` marks the ones
   that count toward F5's floor of distinct Motion+ examples. */
const KINDS = [
  // ── Motion+ components and primitives ──────────────────────────────────────
  { id: "AnimateNumber", re: /\bAnimateNumber\b/, plus: true,
    src: "motion://docs/react/react-animate-number", what: "digits move by layout projection as a value changes" },
  { id: "splitText · line reveal", re: /\bsplitText\s*\(/, plus: true,
    src: "motion://docs/react/text-animation", what: "a headline split into lines and words, each staggered" },
  { id: "AnimateView", re: /\bAnimateView\b/, plus: true,
    src: "motion://docs/react/animate-view", what: "an element animated across a view transition" },
  { id: "Carousel", re: /\bCarousel\b|\buseCarousel\b/, plus: true,
    src: "motion://docs/react/react-carousel", what: "a paged, wheel- and keyboard-driven track" },
  { id: "Ticker · time-driven", re: /<MotionTicker(?![^>]*offset=)/, plus: true,
    src: "motion://examples/react/ticker", what: "an infinite marquee running on velocity" },
  /* ⛔ THIS ROW IS DELIBERATELY UNSATISFIED AND THE REASON IS WORTH KEEPING.
     `Ticker`'s `offset` prop cannot be driven from this app: `motion-plus` pins
     motion 12.43 and the app runs 13.2, so npm nests a second `motion-dom`, and
     the component DETECTS an offset value built by the app's copy — it stops
     its own animation — then never subscribes to it. Measured on
     `/venture/ostium`: a constant `translateX(-792px)` through a 4,540px wall.
     `components/VentureTape.tsx` carries the scroll-driven strip without it. */
  { id: "Ticker · scroll-driven", re: /<MotionTicker[^>]*offset=/, plus: true,
    src: "motion://examples/react/ticker-scroll", what: "the same track, with scroll as its offset — BLOCKED, see the note in this file" },
  /* ⛔ ROUND 12 · TWO ROWS FROM ONE PREMIUM EXAMPLE, AND THEY ARE DISTINCT WAYS
     OF MOVING RATHER THAN ONE. `arc()` decides the SHAPE OF THE PATH between two
     points; an explicit impact `velocity` decides how the thing that receives it
     BEHAVES ON ARRIVAL. A product could take either without the other, which is
     this file's own test for a row. */
  /* ⛔ `path: arc(` AND NOT `arc(`. The first version matched a local helper in
     `draw.tsx` that computes an SVG dasharray and has nothing to do with Motion,
     so the registry claimed a file used a mechanism it does not. A register that
     is wrong about one row is a register nobody can cite. */
  { id: "arc() · a curved path between two points", re: /path:\s*arc\s*\(/, plus: true,
    src: "motion://examples/react/add-to-basket", what: "an animation travels a curve rather than a straight line between where it was and where it lands" },
  { id: "spring handed an impact velocity", re: /velocity:\s*-?\d|velocity:\s*[A-Za-z_$][\w$]*\.getVelocity/, plus: true,
    src: "motion://examples/react/add-to-basket", what: "a spring starts with the speed of the thing that hit it instead of from rest" },
  { id: "ScrambleText", re: /\bScrambleText\b/, plus: true,
    src: "motion://docs/react/react-scramble-text", what: "characters cycle before settling" },
  { id: "usePointerPosition", re: /\busePointerPosition\b/, plus: true,
    src: "motion://examples/react/cursor-floating-target", what: "an element tracks the pointer" },
  { id: "Cursor · custom content", re: /\bCursor\b[\s\S]{0,400}?useCursorState|useCursorState/, plus: true,
    src: "motion://examples/react/cursor-custom-content", what: "a reticule beside the pointer that reads its zone" },
  { id: "Curtains", re: /from "motion-plus\/curtains"/, plus: true,
    src: "motion://docs/react/curtains", what: "a clip-wipe transition between two surfaces" },
  { id: "useMagneticPull", re: /\buseMagneticPull\s*\(/, plus: true,
    src: "motion://docs/react/cursor", what: "a control that leans toward the pointer as it approaches" },
  { id: "Typewriter", re: /\bTypewriter\b/, plus: true,
    src: "motion://docs/react/react-typewriter", what: "text typed with human speed variance, not a monotone interval" },
  { id: "AnimateActivity", re: /\bAnimateActivity\b/, plus: true,
    src: "motion://docs/react/animate-activity", what: "a subtree animated as it is shown or hidden" },
  { id: "useTickerItem · per-item transform", re: /\buseTickerItem\b/, plus: true,
    src: "motion://examples/react/carousel-coverflow", what: "each item transformed by its own distance from centre" },
  { id: "Reorder · drag to order", re: /\bReorder\.(Group|Item)\b/, plus: true,
    src: "motion://docs/react/react-reorder", what: "a list a pointer can re-order, with the others giving way" },
  { id: "useVelocity · scroll speed", re: /\buseVelocity\s*\(/, plus: true,
    src: "motion://examples/react/scroll-velocity-linked-offset", what: "how FAST you scroll drives the transform, not how far" },
  { id: "useAnimationFrame", re: /\buseAnimationFrame\s*\(/, plus: true,
    src: "motion://docs/react/react-use-animation-frame", what: "a value driven off the frame loop rather than off a transition" },
  { id: "useDragControls", re: /\buseDragControls\s*\(/, plus: true,
    src: "motion://docs/react/react-use-drag-controls", what: "a drag started from somewhere other than the thing that moves" },
  { id: "useMotionTemplate", re: /\buseMotionTemplate`/, plus: true,
    src: "motion://docs/react/react-use-motion-template", what: "motion values interpolated into a live CSS string" },
  /* ⛔ §M8 · THE LEAVING ELEMENT ASKS WHY IT IS LEAVING. Every other exit in
     this product is decided by the element that stays; this is the only one
     where the card on its way out reads a fact off the presence context and
     animates differently for it — the one you pressed drops, the ones its
     ground took with it slide aside. */
  { id: "usePresenceData", re: /\busePresenceData\s*\(/, plus: true,
    src: "motion://examples/react/use-presence-data", what: "a leaving element reads why it is leaving and exits differently for it" },

  // ── properties the product animates, each its own way of moving ────────────
  { id: "motionPath · offsetDistance", re: /offsetPath\s*:/, plus: true,
    src: "motion://examples/react/motion-path", what: "an element travels a real SVG path" },
  { id: "path drawing · pathLength", re: /pathLength/, plus: true,
    src: "motion://examples/react/path-drawing", what: "a stroke draws itself along its own length" },
  { id: "clipPath polygon reveal", re: /clipPath[\s\S]{0,80}polygon|useMotionTemplate`polygon/, plus: true,
    src: "motion://examples/react/loading-line-reveal", what: "a cut that opens from a hairline to the full frame" },
  /* ⛔ ROUND 12 · THREE ROWS, AND EACH IS A DIFFERENT WAY OF MOVING.
     `clipPath polygon reveal` above is a KEYFRAMED cut that opens on its own;
     this is a GESTURE mapped through `useTransform` into a clip, and it never
     moves unless a person moves it. `useScroll({ container })` is an ELEMENT's
     own scroll rather than the page's, which is what a list inside a page has.
     `useMotionValueEvent` is a value reporting its own changes to React, which
     is how a mechanism becomes a figure on the screen rather than a flourish. */
  { id: "useTransform · a gesture mapped into a clip", re: /useTransform\([\s\S]{0,160}?inset\(/, plus: true,
    src: "motion://examples/react/image-reveal-slider", what: "a drag position transformed into a clip that wipes between two readings" },
  /* ⛔ ROUND 18 · `onViewportEnter` WITH A READING BAND IS NOT `whileInView`.
     `whileInView` is a prop that animates and knows nothing; this sets React
     STATE from a `viewport.margin` covering a STRIP of the screen, so the row a
     reader is on can carry a fact rather than only a style. */
  { id: "onViewportEnter · a reading band", re: /onViewportEnter[\s\S]{0,240}?margin:\s*"-/, plus: true,
    src: "motion://examples/react/scroll-highlight", what: "the row inside a strip of the screen knows it is the one being read" },
  { id: "useScroll · a container's own scroll", re: /useScroll\(\s*\{\s*container:/, plus: true,
    src: "motion://examples/react/scroll-container", what: "the scroll position of one element rather than the page" },
  { id: "useMotionValueEvent", re: /\buseMotionValueEvent\s*\(/, plus: true,
    src: "motion://docs/react/react-use-motion-value-event", what: "a motion value reporting its own changes, so a figure can be read off it" },
  { id: "scroll-linked parallax", re: /useScroll\([\s\S]{0,200}?offset:\s*\[/, plus: true,
    src: "motion://ui/react/parallax-layers", what: "layers travel at different rates against scroll" },
  { id: "scroll-linked colour resolve", re: /useTransform\([\s\S]{0,120}?(START|--color-ink-2)/, plus: true,
    src: "motion://examples/react/text-scroll-word-reveal", what: "words sharpen from muted ink to full ink as they pass" },
  { id: "layout projection", re: /\blayout(\s|=\{true\}|Id=)/, plus: true,
    src: "motion://docs/react/react-layout-animations", what: "an element animates between two layouts it never tweened" },
  { id: "drag", re: /\bdrag(\s|=|Constraints|Elastic|Controls)/, plus: true,
    src: "motion://docs/react/react-gestures", what: "a surface a pointer can throw" },
  { id: "spring on a motion value", re: /\buseSpring\s*\(/, plus: true,
    src: "motion://docs/react/react-use-spring", what: "a value that carries velocity across interruptions" },
  { id: "whileHover", re: /whileHover=/, plus: false,
    src: "motion://docs/react/react-gestures", what: "a hover state with physics" },
  { id: "whileTap", re: /whileTap=/, plus: false,
    src: "motion://docs/react/react-gestures", what: "a press state with physics" },
  { id: "whileInView", re: /whileInView=/, plus: false,
    src: "motion://docs/react/react-scroll-animations", what: "an entrance fired by the viewport" },
  { id: "AnimatePresence · exit", re: /<AnimatePresence/, plus: false,
    src: "motion://docs/react/react-animate-presence", what: "an element that animates as it leaves" },
  { id: "stagger()", re: /\bstagger\s*\(/, plus: false,
    src: "motion://docs/react/stagger", what: "one interval turned into a sequence of delays" },
  { id: "imperative animate()", re: /\banimate\s*\(/, plus: false,
    src: "motion://docs/react/animate", what: "an animation started from an effect rather than from props" },
];

function files(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) { if (!/node_modules|\.next/.test(p)) out.push(...files(p)); }
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

/* strip block and line comments before matching, so a mechanism NAMED in a
   comment is not counted as a mechanism USED */
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

export function registry() {
  const found = new Map();
  const keyframes = new Map();
  for (const f of files("src")) {
    const raw = readFileSync(f, "utf8");
    const code = strip(raw);
    const rel = relative(process.cwd(), f);
    for (const k of KINDS) {
      if (!k.re.test(code)) continue;
      if (!found.has(k.id)) found.set(k.id, { ...k, where: [] });
      found.get(k.id).where.push(rel);
    }
    /* every named @keyframes block is its own way of moving, and it lives in
       CSS rather than in Motion — counted, never counted toward F5 */
    for (const m of raw.matchAll(/@keyframes\s+([\w-]+)/g))
      (keyframes.get(m[1]) ?? keyframes.set(m[1], []).get(m[1])).push(rel);
  }
  for (const [name, where] of keyframes)
    found.set(`@keyframes ${name}`, { id: `@keyframes ${name}`, plus: false, src: "CSS", what: "a keyframe block", where });
  return found;
}

/* the same scan over globals.css, which is where most keyframes actually live */
function cssKeyframes() {
  const out = new Map();
  for (const f of ["src/app/globals.css"]) {
    let t; try { t = readFileSync(f, "utf8"); } catch { continue; }
    for (const m of t.matchAll(/@keyframes\s+([\w-]+)/g)) out.set(m[1], f);
  }
  return out;
}

const reg = registry();
for (const [name, f] of cssKeyframes())
  if (!reg.has(`@keyframes ${name}`)) reg.set(`@keyframes ${name}`, { id: `@keyframes ${name}`, plus: false, src: "CSS", what: "a keyframe block", where: [f] });

const rows = [...reg.values()].sort((a, z) => (z.plus ? 1 : 0) - (a.plus ? 1 : 0) || a.id.localeCompare(z.id));
const plus = rows.filter((r) => r.plus);

if (process.argv.includes("--write")) {
  const lines = [];
  lines.push("# MECHANISMS — EVERY DISTINCT WAY THIS PRODUCT MOVES");
  lines.push("");
  lines.push("⛔ **GENERATED. Do not edit by hand — `node scripts/mechanisms.mjs --write` rewrites it.**");
  lines.push("*A hand-written register cannot hold F1's one rule, because the next person to paste*");
  lines.push("*`AnimateNumber` into a twenty-first tab does not open the file.*");
  lines.push("");
  lines.push("> ## ⛔ THE RULE, AND IT IS THE WHOLE POINT OF THIS ROUND");
  lines.push("> **`BRIEF-9V` asked for \"three named premium mechanisms per tab\". That is a COUNT, and a**");
  lines.push("> **count is satisfied by repetition — twenty-three tabs met it with the same three.**");
  lines.push("> **A MECHANISM here is a WAY OF MOVING, not a file and not an instance. `AnimateNumber` on**");
  lines.push("> **twenty tabs is ONE row below. A tab's floor is met by mechanisms nothing else uses.**");
  lines.push("");
  lines.push(`**Motion+ mechanisms resolved into the product: ${plus.length}. The floor is ${FLOOR}.** `
    + (plus.length >= FLOOR ? "✅ **met**" : `⛔ **${FLOOR - plus.length} short**`));
  lines.push("");
  lines.push(`**Every way of moving, Motion+ and CSS together: ${rows.length}.**`);
  lines.push("");
  lines.push("## ① THE MOTION+ MECHANISMS — these count toward F5");
  lines.push("");
  lines.push("| mechanism | what it does | source | files |");
  lines.push("|---|---|---|---|");
  for (const r of plus)
    lines.push(`| \`${r.id}\` | ${r.what} | \`${r.src}\` | ${r.where.length} — ${r.where.slice(0, 3).map((w) => `\`${w.replace("src/", "")}\``).join(", ")}${r.where.length > 3 ? ` +${r.where.length - 3}` : ""} |`);
  lines.push("");
  lines.push("## ② THE REST — gestures, presence and CSS keyframes");
  lines.push("");
  lines.push("*Real mechanisms, and none of them counts toward F5: a hover state and a keyframe are*");
  lines.push("*not a premium example resolved from Motion+, and counting them would be the same*");
  lines.push("*self-deception the last round's floor allowed.*");
  lines.push("");
  lines.push("| mechanism | what it does | files |");
  lines.push("|---|---|---|");
  for (const r of rows.filter((x) => !x.plus))
    lines.push(`| \`${r.id}\` | ${r.what} | ${r.where.length} |`);
  lines.push("");
  writeFileSync("MECHANISMS.md", lines.join("\n") + "\n");
  console.log(`MECHANISMS.md written — ${plus.length} Motion+ of a floor of ${FLOOR}, ${rows.length} total.`);
  process.exit(0);
}

console.log(`\n  MECHANISMS — ${plus.length} distinct Motion+ of a floor of ${FLOOR}, ${rows.length} ways of moving in all\n`);
for (const r of rows) console.log(`  ${r.plus ? "+" : " "} ${r.id.padEnd(30)} ${String(r.where.length).padStart(3)} files`);
console.log("");
if (process.argv.includes("--gate") && plus.length < FLOOR) {
  console.log(`  ⛔ F5 FLOOR NOT MET — ${plus.length} of ${FLOOR}\n`);
  process.exit(1);
}
