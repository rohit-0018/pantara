import { orderedText, pauseDetector, rms } from "./segments";

const TICK_MS = 100;
const TOTAL_MS = 120_000;
const RETRY_MS = 4000;

export type Hooks = { base: string; setText: (t: string) => void; onState: (s: { listening: boolean; pending: boolean }) => void; onError: (m: string) => void };
export type Session = { finish(): void; drop(): void };

/** Records the mic in phrases: each pause closes one self-contained file, which is sent while the next is recorded. */
export async function startSession(h: Hooks): Promise<Session> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Uint8Array(analyser.fftSize);
  const det = pauseDetector();
  const ctl = new AbortController();
  const parts: (string | undefined)[] = [];
  let seq = 0, inflight = 0, recording = true, dropped = false, done = false;

  const state = () => h.onState({ listening: recording, pending: inflight > 0 });
  const close = () => {
    if (done) return;
    done = true;
    clearInterval(tick); clearTimeout(cap);
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close().catch(() => {});
    recording = false; state();
  };
  const settle = () => { if (!recording && inflight <= 0) close(); else state(); };

  const post = async (blob: Blob): Promise<{ text?: string; says?: string; busy?: boolean }> => {
    const body = new FormData();
    body.append("audio", blob);
    body.append("lang", navigator.language);
    const res = await fetch("/api/studio/dictate", { method: "POST", body, signal: ctl.signal });
    const j = (await res.json().catch(() => null)) as { ok?: boolean; text?: string; says?: string; busy?: boolean } | null;
    return j?.ok ? { text: j.text ?? "" } : { says: j?.says ?? "Dictation stopped — try again", busy: j?.busy };
  };
  const send = async (blob: Blob, at: number) => {
    let text = "";
    try {
      let r = await post(blob);
      if (r.busy) { await new Promise((ok) => setTimeout(ok, RETRY_MS)); if (!dropped) r = await post(blob); }
      if (r.busy) h.onError("Busy — try again in a minute");
      else if (r.says) h.onError(r.says);
      else text = r.text ?? "";
    } catch { if (!ctl.signal.aborted) h.onError("Pantara could not be reached — try again"); }
    if (dropped) return;
    inflight--; parts[at] = text;
    h.setText(orderedText(h.base, parts));
    settle();
  };

  type Take = { r: MediaRecorder; chunks: Blob[] };
  const begin = (): Take => {
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.start();
    return { r, chunks };
  };

  let cur = begin();
  // a phrase with speech counts as in flight from the cut, so the session cannot close before its file is sent
  const rotate = (last: boolean) => {
    const { r, chunks } = cur;
    const heard = det.spoke, at = heard ? seq++ : -1;
    if (heard) inflight++;
    det.reset();
    if (last) recording = false; else cur = begin();
    r.onstop = () => {
      if (dropped) return;
      if (heard && chunks.length) void send(new Blob(chunks, { type: r.mimeType || "audio/webm" }), at);
      else { if (heard) { inflight--; parts[at] = ""; } settle(); }
    };
    r.stop();
    state();
  };
  const tick = setInterval(() => {
    analyser.getByteTimeDomainData(buf);
    if (det.push(rms(buf), performance.now()) === "cut") rotate(false);
  }, TICK_MS);
  const cap = setTimeout(() => finish(), TOTAL_MS);
  function finish() { if (recording) { clearInterval(tick); clearTimeout(cap); rotate(true); } }
  state();

  return {
    finish,
    drop() {
      dropped = true; ctl.abort();
      if (cur.r.state !== "inactive") cur.r.stop();
      close();
    },
  };
}
