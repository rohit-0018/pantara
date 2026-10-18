// Next runs this once per server start: every module's event listeners and job handlers are registered before any request.
// Without it, a server action that emits job.accepted would find no money listener and create no hold (found by the week-2 journey).
export async function register() {
  // eslint-disable-next-line no-restricted-syntax -- NEXT_RUNTIME is Next's own flag, read before core/env can load
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("@/registry/jobs");
    (await import("@/core/files")).loadSharp(); // a missing sharp is said in the log at start, not at the first upload (28 K-9)
  }
}
