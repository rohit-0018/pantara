"use client";
// Six moving card pictures of our own (user 2026-11-26: Particles and Terrain out of Moving, six more in): one small WebGL runner and a
// fragment program each, drawn in the template's tones (deep ground, solid, pale light). Slow, nothing follows the pointer, a 1.5 device
// pixel cap, paused while the tab is hidden, the context dropped on unmount. Mounted by jobs/ui/card-bg/CardMotion as the React Bits ones are.
import { useEffect, useRef } from "react";

export type CardShaderName = "aurora" | "swirl" | "opal" | "tide" | "haze" | "beams";

const HEAD = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; } return v; }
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
  // ribbons turning slowly round a centre, as cream stirred into coffee
  swirl: `void main() {
    vec2 p = (gl_FragCoord.xy - vec2(0.42, 0.55) * uRes) / uRes.y; float t = uTime * 0.14;
    float r = length(p), a = atan(p.y, p.x);
    float w = sin(a * 3.0 + r * 7.0 - t * 2.0 + sin(r * 3.5 - t) * 1.6 + fbm(p * 2.0 + t) * 1.4);
    float band = smoothstep(-0.2, 1.0, w) * smoothstep(0.0, 0.32, r); // the centre melts into the ground instead of pinching to a point
    vec3 col = mix(uB, uA, band * smoothstep(1.4, 0.05, r));
    col += uC * pow(max(w, 0.0), 8.0) * 0.55 * smoothstep(1.2, 0.1, r) * smoothstep(0.05, 0.4, r);
    col *= 0.82 + 0.18 * smoothstep(1.5, 0.0, r);
    gl_FragColor = vec4(col, 1.0);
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
  // soft lights drifting and blending, as a haze at dusk, with a fine grain so the blend never bands
  haze: `void main() {
    float ar = uRes.x / uRes.y; vec2 p = gl_FragCoord.xy / uRes.y; float t = uTime * 0.11;
    vec2 warp = 0.18 * (vec2(fbm(p * 1.8 + t), fbm(p * 1.8 - t + 5.2)) - 0.5);
    vec3 col = uB;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      vec2 c = vec2(0.5 * ar, 0.5) + vec2(0.36 * ar * sin(t * (0.7 + k * 0.21) + k * 1.9), 0.34 * cos(t * (0.6 + k * 0.17) + k * 2.7));
      vec3 tone = k < 0.5 ? uA : k < 1.5 ? mix(uA, uC, 0.55) : k < 2.5 ? mix(uA, uB, 0.25) : uC;
      float r = k < 2.5 ? 0.52 : 0.3; // the palest light is the smallest, a highlight
      col = mix(col, tone, pow(smoothstep(r, 0.0, length(p + warp - c)), 1.4) * 0.92);
    }
    col += (hash(gl_FragCoord.xy + fract(uTime * 0.37) * 91.0) - 0.5) * 0.035;
    gl_FragColor = vec4(col, 1.0);
  }`,
  // soft beams turning slowly from a corner, as from a stage light
  beams: `void main() {
    vec2 p = (gl_FragCoord.xy - vec2(uRes.x * 0.12, uRes.y * 1.05)) / uRes.y; float t = uTime * 0.09;
    float a = atan(p.y, p.x); float r = length(p);
    float b = pow(0.5 + 0.5 * sin(a * 9.0 + t * 2.0 + sin(a * 3.0 - t) * 1.5), 6.0);
    float b2 = pow(0.5 + 0.5 * sin(a * 5.0 - t * 1.4), 10.0);
    vec3 col = uB * (0.8 + 0.2 * smoothstep(1.6, 0.0, r));
    col += mix(uA, uC, b2) * (b * 0.75 + b2 * 0.5) * smoothstep(1.9, 0.1, r);
    col += uC * 0.12 * fbm(p * 3.0 + t);
    gl_FragColor = vec4(col, 1.0);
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
