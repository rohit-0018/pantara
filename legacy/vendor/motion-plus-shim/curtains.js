/** curtains(update, { effect, scope }) — runs `update` inside a View Transition when available, else immediately. */
export function wipe(opts = {}) { return { kind: "wipe", direction: opts.direction ?? "left" }; }
export function curtains(update, _opts = {}) {
  const doc = typeof document !== "undefined" ? document : null;
  if (doc && typeof doc.startViewTransition === "function") {
    try { return doc.startViewTransition(() => update()).finished.catch(() => {}); } catch { /* fall through */ }
  }
  update();
  return Promise.resolve();
}
