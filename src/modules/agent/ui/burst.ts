const PROJECT = ["🚀", "✨", "🎯", "💎", "🔥", "🏆"];
const WORK = ["🛠️", "⚡", "✅"];
const BRAND = ["--color-brand", "--color-verified", "--color-brand-deep2", "--color-brand-lo"];
let last = 0;

/** A short emoji burst from the clicked row; never on load, one at a time. */
export async function burst(from: HTMLElement, job = false) {
  const now = Date.now();
  if (now - last < 800) return;
  last = now;
  const r = from.getBoundingClientRect();
  const css = getComputedStyle(document.documentElement);
  try {
  const { default: confetti } = await import("canvas-confetti");
  const origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  const base = { origin, spread: 70, startVelocity: 22, ticks: 80, gravity: 1.1, zIndex: 60, disableForReducedMotion: true };
  const pick = [...(job ? WORK : PROJECT)].sort(() => Math.random() - 0.5).slice(0, 4);
  confetti({ ...base, particleCount: 12, scalar: 1.6, shapes: pick.map((text) => confetti.shapeFromText({ text, scalar: 1.6 })) });
  confetti({ ...base, particleCount: 14, scalar: 0.7, colors: BRAND.map((h) => css.getPropertyValue(h).trim()).filter(Boolean) });
  } catch { /* decoration only */ }
}
