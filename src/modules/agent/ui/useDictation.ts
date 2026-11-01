"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { mergeDictation } from "./dictation";
import { startSession, type Session } from "./serverDictation";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type Ctor = new () => Rec;

const ctor = (): Ctor | undefined => {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const never = () => () => {};
const BLOCKED = "Microphone blocked — allow it in the browser";
// Chrome's dictation runs on Google's speech service, which Brave, Arc and other Chromium builds do not carry
const SAYS: Record<string, string> = { "not-allowed": BLOCKED, "service-not-allowed": BLOCKED,
  network: "This browser can't reach a speech service — try Chrome, Edge or Safari",
  "audio-capture": "No microphone reached — allow the browser in System Settings › Privacy › Microphone",
  "language-not-supported": "Dictation doesn't support this browser's language" };

const NO_SERVICE = new Set(["network", "service-not-allowed"]);

export function useDictation(setText: (t: string) => void, server = false) {
  const hasSpeech = useSyncExternalStore(never, () => !!ctor(), () => false);
  const canRecord = useSyncExternalStore(never, () => server && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined", () => false);
  const supported = hasSpeech || canRecord;
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Rec | null>(null);
  const ses = useRef<Session | null>(null);
  const starting = useRef(false);
  const alive = useRef(true);
  const failover = useRef<string | null>(null);
  const useServer = useRef(false);

  const record = useCallback(async (base: string) => {
    if (ses.current || starting.current) return;
    starting.current = true;
    setError(null);
    try {
      const s = await startSession({ base, setText, onError: (m) => { if (alive.current) setError(m); },
        onState: (x) => { if (!alive.current) return; setListening(x.listening); setTranscribing(x.pending); if (!x.listening && !x.pending) ses.current = null; } });
      if (alive.current) ses.current = s; else s.drop();
    } catch (e) {
      setError((e as DOMException)?.name === "NotFoundError" ? SAYS["audio-capture"]! : BLOCKED);
    } finally { starting.current = false; }
  }, [setText]);

  const cut = useCallback(() => {
    const r = rec.current; if (r) { r.onresult = null; r.stop(); }
    ses.current?.drop(); ses.current = null; setTranscribing(false); setListening(false);
  }, []);

  const stop = useCallback(() => { rec.current?.stop(); ses.current?.finish(); }, []);

  const start = useCallback((base: string) => {
    const C = ctor();
    if (ses.current || starting.current) return;
    if (canRecord && (!C || useServer.current)) { void record(base); return; }
    if (!C || rec.current) return;
    const r = new C();
    r.lang = navigator.language; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let spoken = "", interim = "";
      for (let i = 0; i < e.results.length; i++) { const x = e.results[i]!; if (x.isFinal) spoken += x[0]!.transcript; else interim += x[0]!.transcript; }
      setText(mergeDictation(base, spoken, interim));
    };
    r.onerror = (e) => {
      if (canRecord && NO_SERVICE.has(e.error)) { useServer.current = true; failover.current = base; return; }
      if (e.error !== "no-speech" && e.error !== "aborted") setError(SAYS[e.error] ?? `Dictation stopped (${e.error}) — try again`);
    };
    r.onend = () => {
      rec.current = null; setListening(false);
      const again = failover.current; failover.current = null;
      if (again !== null) void record(again);
    };
    setError(null);
    rec.current = r;
    try { r.start(); setListening(true); } catch { rec.current = null; setError("Dictation stopped — try again"); }
  }, [setText, canRecord, record]);

  useEffect(() => {
    if (!listening) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") stop(); };
    document.addEventListener("keydown", esc);
    window.addEventListener("blur", stop);
    return () => { document.removeEventListener("keydown", esc); window.removeEventListener("blur", stop); };
  }, [listening, stop]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const r = rec.current; if (r) { r.onend = null; r.abort(); }
      ses.current?.drop();
    };
  }, []);

  return { supported, listening, transcribing, error, toggle: (base: string) => (listening ? stop() : start(base)), stop, cut };
}
