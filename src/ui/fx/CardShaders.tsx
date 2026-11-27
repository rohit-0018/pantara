"use client";
// Six moving card pictures of our own (user 2026-11-26: Particles and Terrain out of Moving, six more in): one small WebGL runner and a
// fragment program each, drawn in the template's tones (deep ground, solid, pale light). Slow, nothing follows the pointer, a 1.5 device
// pixel cap, paused while the tab is hidden, the context dropped on unmount. Mounted by jobs/ui/card-bg/CardMotion as the React Bits ones are.
// Swirl, Haze and Beams out (Kirill 2026-11-27: "the swirl, haze and beams look unclear. Look at chrome, that is clean"): Pearl, Drape and
// Glass in their place, three glossy surfaces with crisp light on smooth colour and nothing grainy.
import { useEffect, useRef } from "react";

export type CardShaderName = "aurora" | "pearl" | "opal" | "tide" | "drape" | "glass";

// high precision where the phone has it: the glossy three take their surface's slope from two nearby samples, which medium precision
// would turn to speckle
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; } return v; }
`;

// The glossy three (Pearl, Drape, Glass) share a room: what a polished surface mirrors. The card's tones run from the floor (deep, some
// way toward solid) below to solid above, and one lamp hangs in it, a rounded rectangle in the pale tone with an edge as soft as `edge`.
// Seen straight on (looking down 0,0,-1), a surface whose normal is n mirrors the room at 2 n.z n.xy. `even` lays a step smaller than
// one 8-bit level over the result, fixed to the pixel (the same Chrome does), only so a long smooth gradient never shows bands.
const GLOSS = `
vec3 room(vec2 r, vec2 at, vec2 size, float edge, float floorTone) {
  vec3 c = mix(mix(uB, uA, floorTone), uA, smoothstep(-0.9, 0.8, r.y));
  vec2 q = (r - at) / size; q *= q;
  float d = sqrt(sqrt(dot(q, q)));
  return mix(c, uC, (1.0 - smoothstep(1.0 - edge, 1.0 + edge * 0.3, d)) * 0.95);
}
vec3 mirrorOf(vec3 n, vec2 at, vec2 size, float edge, float floorTone) { return room(2.0 * n.z * n.xy, at, size, edge, floorTone); }
vec3 hueTurn(vec3 c, float a) { const vec3 k = vec3(0.57735); float ca = cos(a); return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca); }
vec3 even(vec3 c) { return c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }
`;

const PROGRAMS: Record<CardShaderName, string> = {
  // curtains of light hanging over a dark ground, drifting sideways
  aurora: `void main() {
    vec2 uv = gl_FragCoord.xy / uRes; float t = uTime * 0.12;
    vec3 col = uB * (0.75 + 0.25 * uv.y);
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float y = 0.58 + 0.14 * sin(uv.x * (2.4 + k * 0.7) + t * (1.0 + k * 0.35) + k * 2.1) + 0.12 * (fbm(vec2(uv.x * 1.6 + t * 0.6, k * 3.1)) - 0.5);
      float d = uv.y - y;
      float curtain = exp(-d * d * 55.0) + 0.55 * smoothstep(0.0, -0.35, d) * exp(-abs(d) * 3.5);
      float streak = 0.55 + 0.45 * fbm(vec2(uv.x * 26.0 + k * 9.0, t * 1.4));
      col += mix(uA, uC, k / 2.0) * curtain * streak * (0.75 - k * 0.18);
    }
    gl_FragColor = vec4(col, 1.0);
  }`,
  // a pearl's lustre: a glossy surface flowing slowly, the lamp caught in it as clean streaks, the lit parts turning a little through the
  // hue as the surface turns (nacre), the shadows keeping the card's own deep
  pearl: GLOSS + `
  float pearlAt(vec2 p, float t) {
    vec2 q = p * 1.9;
    for (int i = 1; i < 4; i++) {
      float k = float(i);
      q.x += 0.5 / k * cos(k * 1.3 * q.y + t + k);
      q.y += 0.5 / k * cos(k * 1.1 * q.x - t * 0.8 + 2.0 * k);
    }
    return sin(q.x * 1.3 + q.y + t * 0.5);
  }
  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; float t = uTime * 0.08;
    float h = pearlAt(p, t);
    vec3 n = normalize(vec3(-(pearlAt(p + vec2(0.003, 0.0), t) - h) / 0.003 * 0.2, -(pearlAt(p + vec2(0.0, 0.003), t) - h) / 0.003 * 0.2, 1.0));
    vec3 col = mirrorOf(n, vec2(-0.3, 0.46), vec2(0.42, 0.2), 0.14, 0.18);
    vec3 turned = hueTurn(col, (n.x - n.y) * 1.6 + h * 0.3);
    col = mix(col, turned, smoothstep(0.12, 0.55, dot(col, vec3(0.299, 0.587, 0.114))) * 0.8);
    gl_FragColor = vec4(even(col), 1.0);
  }`,
  // an oil-film sheen, its colour shifting through the template's hue
  opal: `void main() {
    vec2 uv = gl_FragCoord.xy / uRes.y; float t = uTime * 0.07;
    float f = fbm(uv * 2.2 + vec2(t, -t * 0.6) + fbm(uv * 1.4 - t));
    vec3 film = 0.5 + 0.5 * cos(6.2831 * (f * 1.4 + vec3(0.0, 0.18, 0.36)));
    vec3 col = mix(uB, uA, 0.35 + 0.65 * f);
    col = mix(col, film * mix(uC, vec3(1.0), 0.3), 0.32);
    col += uC * pow(smoothstep(0.55, 0.85, f), 3.0) * 0.5;
    gl_FragColor = vec4(col, 1.0);
  }`,
  // fine lines riding a swell, as a tide does
  tide: `void main() {
    vec2 uv = gl_FragCoord.xy / uRes; float t = uTime * 0.25;
    vec3 col = mix(uB, mix(uB, uA, 0.45), uv.y);
    for (int i = 0; i < 14; i++) {
      float k = float(i) / 13.0;
      float y = 0.12 + k * 0.78 + 0.06 * sin(uv.x * 5.0 + t + k * 5.0) + 0.035 * sin(uv.x * 11.0 - t * 1.6 + k * 9.0);
      float line = smoothstep(0.006, 0.0, abs(uv.y - y));
      col += mix(uA, uC, k) * line * (0.35 + 0.65 * k);
    }
    gl_FragColor = vec4(col, 1.0);
  }`,
  // soft satin folds: long folds across the card, rolling slowly, each crest catching a wide lamp as a clean line of sheen
  drape: GLOSS + `
  float drapeAt(vec2 p, float t) {
    float u = dot(p, vec2(0.42, 0.91)), v = dot(p, vec2(-0.91, 0.42));
    float w = u * 6.5 + 0.9 * sin(v * 1.6 + t) + 0.4 * sin(v * 3.1 - t * 0.6 + 1.0);
    return sin(w) + 0.3 * sin(w * 2.0 + v * 0.7 + t * 0.4);
  }
  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; float t = uTime * 0.12;
    float h = drapeAt(p, t);
    vec3 n = normalize(vec3(-(drapeAt(p + vec2(0.003, 0.0), t) - h) / 0.003 * 0.05, -(drapeAt(p + vec2(0.0, 0.003), t) - h) / 0.003 * 0.05, 1.0));
    gl_FragColor = vec4(even(mirrorOf(n, vec2(0.05, 0.5), vec2(0.95, 0.14), 0.6, 0.3)), 1.0);
  }`,
  // a calm glass ripple: rings spreading slowly from just past the top right corner, the card's tones seen bent through them, a small
  // lamp mirrored in each ring as a clean glint
  glass: GLOSS + `
  float glassAt(vec2 p, float t) {
    vec2 d = p - vec2(0.56 * uRes.x / uRes.y, 0.58);
    float r = sqrt(dot(d, d) + 0.004);
    return sin(r * 12.0 - t) * 0.05 * (1.0 - smoothstep(0.0, 2.6, r));
  }
  void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; float t = uTime * 0.55;
    float h = glassAt(p, t);
    vec3 n = normalize(vec3(-(glassAt(p + vec2(0.003, 0.0), t) - h) / 0.003, -(glassAt(p + vec2(0.0, 0.003), t) - h) / 0.003, 1.0));
    vec2 b = p + n.xy * 0.4;
    vec3 col = mix(uB, uA, 0.9 * smoothstep(-0.75, 0.75, b.x * 0.5 + b.y));
    vec3 lit = mirrorOf(n, vec2(-0.3, 0.5), vec2(0.55, 0.09), 0.2, 0.0);
    col = mix(col, lit, smoothstep(0.02, 0.12, length(n.xy)) * 0.6);
    gl_FragColor = vec4(even(col), 1.0);
  }`,
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

export default function CardShader({ name, solid, deep, pale, speed = 1, dpr = 1 }: { name: CardShaderName; /** #rrggbb */ solid: string; deep: string; pale: string; speed?: number; dpr?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // a canvas of its own each run: a context lost on cleanup is never handed back to the next run (React runs effects twice in
    // development, and again whenever the tones change)
    const host = box.current;
    if (!host) return;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 w-full h-full block";
    host.appendChild(canvas);
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) { canvas.remove(); return; }
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(`card picture ${name}: ${gl.getShaderInfoLog(s)}`); // the card keeps its still
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }"));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, HEAD + PROGRAMS[name]));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); return; } // the card keeps its still
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform3fv(u("uA"), hex(solid)); gl.uniform3fv(u("uB"), hex(deep)); gl.uniform3fv(u("uC"), hex(pale));
    const uRes = u("uRes"), uTime = u("uTime");
    const fit = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); }
    };
    const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
    // each card starts at its own moment, so a row of the same picture never moves in step
    const start = performance.now() - Math.random() * 20_000;
    let raf = 0;
    const frame = (now: number) => {
      if (!document.hidden) { gl.uniform1f(uTime, ((now - start) / 1000) * speed); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove(); };
  }, [name, solid, deep, pale, speed, dpr]);
  return <div ref={box} aria-hidden className="absolute inset-0" />;
}
