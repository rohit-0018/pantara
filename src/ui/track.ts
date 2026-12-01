// A tracked click (design/41): one of the fixed names core/activity CLICKS allows, sent as a beacon that never slows the page or fails it.
// What the person typed is never sent; the server keeps the person only with their analytics consent.
export function track(name: string, data: Record<string, string | number | boolean> = {}) {
  if (typeof navigator === "undefined") return;
  try {
    const body = JSON.stringify({ kind: "click", name, data });
    if (!navigator.sendBeacon?.("/api/activity", new Blob([body], { type: "application/json" }))) void fetch("/api/activity", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  } catch { /* never in the way */ }
}
