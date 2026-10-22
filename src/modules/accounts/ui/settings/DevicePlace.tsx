"use client";
// A device's own location on Sessions and devices (0052): only ever with the browser's permission. Granted already, it is kept fresh
// quietly (an hour at a time); not asked yet, the person presses a button and the browser asks; blocked, it says so and asks nothing.
// The place is rounded on the server to about a kilometre (accounts.setSessionPlace).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sessionPlaceAction } from "@/app/_actions/settings";

const FRESH_MS = 60 * 60_000;
const KEY = "pantara.place.at";
type Perm = "granted" | "prompt" | "denied" | "none";

function locate(): Promise<GeolocationPosition> {
  return new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: false, maximumAge: 10 * 60_000, timeout: 15_000 }));
}
async function permission(): Promise<Perm> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return "none";
  try { return (await navigator.permissions.query({ name: "geolocation" })).state; } catch { return "prompt"; } // no Permissions API: asking is the only way to know
}
const save = (p: GeolocationPosition) => sessionPlaceAction({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy });
const stale = () => { try { return Date.now() - Number(localStorage.getItem(KEY) ?? 0) > FRESH_MS; } catch { return true; } };
const stamp = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* private mode: it refreshes again next time */ } };

/** Keeps this device's place fresh, only where location is already allowed; asks nothing. Mounted once in the member shell. */
export function DevicePlaceSync() {
  useEffect(() => {
    let gone = false;
    void (async () => {
      if ((await permission()) !== "granted" || !stale() || gone) return;
      try { const o = await save(await locate()); if (o.ok) stamp(); } catch { /* no fix: nothing kept, nothing said */ }
    })();
    return () => { gone = true; };
  }, []);
  return null;
}

/** On this device's own row: the button that lets the browser ask, or why it cannot. */
export function DevicePlace({ has }: { has: boolean }) {
  const [perm, setPerm] = useState<Perm | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => { void permission().then(setPerm); }, []);
  const share = async () => {
    setBusy(true); setSaid(null);
    try {
      const o = await save(await locate());
      if (o.ok) { stamp(); router.refresh(); } else setSaid(o.says);
    } catch (e) {
      setSaid((e as GeolocationPositionError)?.code === 1 ? "Location was not allowed, so nothing is kept." : "This device could not find its location just now. Try again outside or near a window.");
      setPerm(await permission());
    } finally { setBusy(false); }
  };
  if (perm === null || perm === "none") return null;
  if (perm === "denied") return has ? null : <p className="text-[12px] text-ink-3">Location is blocked for Pantara in this browser; the place shown is the network&apos;s.</p>;
  if (perm === "granted" && has) return null; // kept fresh by DevicePlaceSync
  return (
    <span className="inline-flex items-center gap-2 flex-wrap">
      <button type="button" onClick={share} aria-busy={busy || undefined} className="inline-flex items-center h-8 px-3 rounded-full border border-line bg-surface text-[12.5px] font-semibold hover:bg-sunk">
        {busy ? "Finding it…" : has ? "Update its location" : "Share its location"}
      </button>
      {said && <span role="status" className="text-[12px] text-disputed-deep">{said}</span>}
    </span>
  );
}
