"use client";
// The opening room's ground (the user, 2026-12-01: "reactbits.dev/backgrounds/molten-metal, maybe this", after Neon Glyphs): React Bits'
// Molten Metal (DavidHDev/react-bits, src/ts-default/Backgrounds/MoltenMetal, MIT with Commons Clause), its shader kept as it is, set in
// Pantara's colours: swirling filaments running from the room's violet through the persimmon to a white-hot core, flowing slowly; they
// heat up along the pointer's trail and flare where the room is pressed (not on its links and buttons). Settings are fixed here rather
// than props. Plain WebGL2, drawn only while on screen and stopping once nothing changes; none at all where WebGL2 is missing (the ink
// stands); still with reduced motion.
import { useEffect, useRef } from "react";

type RGB = [number, number, number];
type TrailPoint = { at: number[]; time: number; arrive: number; weight: number; live: boolean };
type Flare = { at: number[]; time: number };

const MAX_COLORS = 6;
const TRAIL = 16;
const MAX_FLARES = 8;
const SAMPLE_SECONDS = 0.06;
const TRAIL_SECONDS = 0.9;
const FLARE_SECONDS = 1.8;
const INTRO_SECONDS = 2.4;
const FLOW_START = 0.4;

// Pantara's colours, coolest to hottest: the room's violet lifted, the persimmon, its light, and the core
const PALETTE: RGB[] = ["#3b1d6e", "#ff4d2e", "#ff9a7a", "#fff6f2"].map((hex) => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255]);
const SET = {
  speed: 0.3, scale: 4, detail: 3, glow: 1.6, thickness: 1, swirl: 1, fold: -0.2, blackPoint: 0.2 * (1 - 0.75), brightness: 1.15,
  balance: 0.5, rotation: 0, offset: [0, 0.08], drift: 0.3, grain: 0.04, opacity: 0.9, mouseStrength: 0.5, dpr: 1.5,
};

const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uClock;
uniform float uScale;
uniform float uDetail;
uniform float uGlow;
uniform float uThickness;
uniform float uSwirl;
uniform float uFold;
uniform float uBlackPoint;
uniform float uBrightness;
uniform float uBalance;
uniform float uGrain;
uniform float uOpacity;
uniform vec2 uOffset;
uniform vec2 uRotation;
uniform vec2 uDrift;
uniform vec3 uColors[${MAX_COLORS}];
uniform int uColorCount;
uniform vec3 uReveal;
uniform vec4 uTrail[${TRAIL}];
uniform float uTrailWeight[${TRAIL}];
uniform int uTrailCount;
uniform vec4 uFlares[${MAX_FLARES}];
uniform int uFlareCount;
uniform vec4 uHeat;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 palette(float g) {
  if (uColorCount <= 1) return uColors[0];
  float t = g < uBalance ? 0.5 * g / uBalance : 0.5 + 0.5 * (g - uBalance) / (1.0 - uBalance);
  float scaled = t * float(uColorCount - 1);
  int index = int(min(floor(scaled), float(uColorCount - 2)));
  return mix(uColors[index], uColors[index + 1], smoothstep(0.0, 1.0, scaled - float(index)));
}

float warmth(float age, float weight, vec2 offset) {
  float life = clamp(age / ${TRAIL_SECONDS.toFixed(2)}, 0.0, 1.0);
  vec2 spread = offset / (uHeat.z * (1.0 + 0.8 * life));
  return weight * (1.0 - life) * (1.0 - life) * exp(-dot(spread, spread));
}

float trailHeat(vec2 q) {
  float heat = 0.0;
  for (int k = 0; k < ${TRAIL}; k++) {
    if (k >= uTrailCount) break;
    vec4 a = uTrail[k];
    float weight = uTrailWeight[k];
    heat = max(heat, warmth(a.z, weight, q - a.xy));
    int next = min(k + 1, ${TRAIL - 1});
    if (next == k || next >= uTrailCount) continue;
    vec4 b = uTrail[next];
    float older = uTrailWeight[next];
    vec2 ab = b.xy - a.xy;
    float span = dot(ab, ab);
    float t = span > 1e-10 ? clamp(dot(q - a.xy, ab) / span, 0.0, 1.0) : 0.0;
    float even = smoothstep(0.0, uHeat.z, sqrt(span));
    float age = mix(min(a.w, b.z), mix(a.w, b.z, t), even);
    float strength = mix(max(weight, older), mix(weight, older, t), even);
    heat = max(heat, warmth(age, strength, q - a.xy - ab * t));
  }
  return heat;
}

float flareHeat(vec2 q) {
  float heat = 0.0;
  for (int k = 0; k < ${MAX_FLARES}; k++) {
    if (k >= uFlareCount) break;
    vec4 f = uFlares[k];
    float life = clamp(f.z / ${FLARE_SECONDS.toFixed(2)}, 0.0, 1.0);
    float rise = 1.0 - exp(-f.z / 0.07);
    float fall = exp(-3.0 * life) * (1.0 - life) * (1.0 - life);
    vec2 offset = (q - f.xy) / (uHeat.z * (0.9 + 1.6 * sqrt(life)));
    heat += rise * fall * exp(-dot(offset, offset));
  }
  return heat;
}

void main() {
  float time = uTime;
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  vec2 q = uv - uOffset;
  vec2 view = vec2(q.x * uRotation.x - q.y * uRotation.y, q.x * uRotation.y + q.y * uRotation.x);
  vec2 p = uScale * view - 0.5;
  p += uDrift;

  float heat = 0.0;
  float flare = 0.0;
  if (uHeat.w > 0.5) {
    heat = trailHeat(uv) * uHeat.x;
    flare = flareHeat(uv) * uHeat.y;
  }
  float power = uThickness * (1.0 + (heat + flare) * 0.45);

  vec2 i = p;
  float c = 0.0;
  float blurred = 0.0;
  float r = length(p + vec2(sin(time), sin(time * 0.3 + 5.0)) * 0.5);
  float d = length(p);
  float rot = d + time + p.x * uSwirl;
  float cosRot = cos(rot);
  mat2 warp = mat2(cos(rot - sin(time / 5.0)), sin(rot), -sin(cosRot - time), cosRot) * uFold;
  float layers = ceil(uDetail);

  for (float n = 0.0; n < 8.0; n++) {
    if (n >= layers) break;
    p *= warp;
    float t = r - time / (n + 3.0);
    i -= p + vec2(cos(t - i.x - r) + sin(t + i.y), sin(t - i.y) + cos(t + i.x) + r);
    float l = length(vec2(sin(i.x + t), cos(i.y + t)));
    float footprint = 0.5 * length(vec2(dFdx(l), dFdy(l)));
    l = sqrt(l * l + footprint * footprint);
    float weight = clamp(uDetail - n, 0.0, 1.0);
    c += weight * uGlow / (power == 1.0 ? l : pow(max(l, 1e-6), power));
    if (uReveal.y > 0.5) blurred += weight * uGlow / sqrt(l * l + 0.0025);
  }

  c /= 6.0;
  c *= 1.0 + heat * 0.25 + flare * 0.6;

  float reveal = 1.0;
  float front = 0.0;
  if (uReveal.y > 0.5) {
    float level = log(max(blurred / 6.0, 1e-5)) - uReveal.x;
    reveal = smoothstep(-1.0, 1.0, level) * smoothstep(0.0, 0.08, uReveal.z);
    front = 0.2 * exp(-level * level * 1.5) * smoothstep(-2.6, -0.6, uReveal.x);
  }

  float g = clamp(max(c - uBlackPoint, 0.0) * uBrightness + front, 0.0, 1.0);
  vec3 col = palette(g);
  float noise = hash(gl_FragCoord.xy + fract(uClock) * 97.0) - 0.5;
  float a = g + noise * uGrain;
  a = clamp(a + noise / 255.0, 0.0, 1.0) * reveal * uOpacity;
  outColor = vec4(col * a, a);
}`;

const UNIFORMS = ["uResolution", "uTime", "uClock", "uScale", "uDetail", "uGlow", "uThickness", "uSwirl", "uFold", "uBlackPoint", "uBrightness", "uBalance", "uGrain", "uOpacity", "uOffset", "uRotation", "uDrift", "uColors", "uColorCount", "uReveal", "uTrail", "uTrailWeight", "uTrailCount", "uFlares", "uFlareCount", "uHeat"];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
  return shader;
};
const prefersReduced = () => typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

export function MoltenMetal({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = box.current;
    if (!container) return;
    const s = SET;
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 block size-full";
    container.appendChild(canvas);
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) { canvas.remove(); return; }
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) { canvas.remove(); return; }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "aPosition");
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); canvas.remove(); return; }
    const u: Record<string, WebGLUniformLocation | null> = {};
    for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const colorData = new Float32Array(MAX_COLORS * 3);
    PALETTE.forEach((rgb, index) => colorData.set(rgb, index * 3));
    const trailData = new Float32Array(TRAIL * 4);
    const weightData = new Float32Array(TRAIL);
    const flareData = new Float32Array(MAX_FLARES * 4);
    const state = {
      width: 1, height: 1, time: FLOW_START, clock: 0, last: 0, raf: 0, visible: false, introAt: -1,
      pointer: [0.5, 0.5], inside: false, presence: 0, drift: [0, 0], trail: [] as TrailPoint[], flares: [] as Flare[], quiet: 0,
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, s.dpr);
      const width = Math.max(1, Math.round(container.clientWidth * ratio)), height = Math.max(1, Math.round(container.clientHeight * ratio));
      if (width === state.width && height === state.height) return;
      state.quiet = 0; state.width = width; state.height = height; canvas.width = width; canvas.height = height;
    };
    const toView = (point: number[]) => [(point[0]! - 0.5) * (state.width / Math.max(state.height, 1)), 0.5 - point[1]!];
    const introProgress = (reduced: boolean) => (reduced || state.introAt < 0 ? 1 : clamp((state.clock - state.introAt) / INTRO_SECONDS, 0, 1));

    const render = (reduced: boolean) => {
      const progress = introProgress(reduced);
      const aspect = state.width / Math.max(state.height, 1);
      gl.viewport(0, 0, state.width, state.height);
      gl.uniform2f(u.uResolution!, state.width, state.height);
      gl.uniform1f(u.uTime!, state.time);
      gl.uniform1f(u.uClock!, state.clock);
      gl.uniform1f(u.uScale!, s.scale);
      gl.uniform1f(u.uDetail!, s.detail);
      gl.uniform1f(u.uGlow!, s.glow * 0.1);
      gl.uniform1f(u.uThickness!, s.thickness);
      gl.uniform1f(u.uSwirl!, s.swirl);
      gl.uniform1f(u.uFold!, s.fold);
      gl.uniform1f(u.uBlackPoint!, s.blackPoint);
      gl.uniform1f(u.uBrightness!, s.brightness);
      gl.uniform1f(u.uBalance!, s.balance);
      gl.uniform1f(u.uGrain!, s.grain);
      gl.uniform1f(u.uOpacity!, s.opacity);
      gl.uniform2f(u.uOffset!, s.offset[0]! * aspect, -s.offset[1]!);
      gl.uniform2f(u.uRotation!, Math.cos(s.rotation), Math.sin(s.rotation));
      gl.uniform2f(u.uDrift!, state.drift[0]!, state.drift[1]!);
      gl.uniform3fv(u.uColors!, colorData);
      gl.uniform1i(u.uColorCount!, PALETTE.length);
      gl.uniform3f(u.uReveal!, Math.log(1.6) + Math.log(0.01 / 1.6) * progress, progress < 1 ? 1 : 0, progress);
      trailData.fill(0); weightData.fill(0);
      state.trail.forEach((point, index) => {
        const [x, y] = toView(point.at);
        trailData.set([x!, y!, state.clock - point.time, state.clock - point.arrive], index * 4);
        weightData[index] = point.weight;
      });
      gl.uniform4fv(u.uTrail!, trailData);
      gl.uniform1fv(u.uTrailWeight!, weightData);
      gl.uniform1i(u.uTrailCount!, state.trail.length);
      flareData.fill(0);
      state.flares.forEach((flare, index) => { const [x, y] = toView(flare.at); flareData.set([x!, y!, state.clock - flare.time, 1], index * 4); });
      gl.uniform4fv(u.uFlares!, flareData);
      gl.uniform1i(u.uFlareCount!, state.flares.length);
      gl.uniform4f(u.uHeat!, s.mouseStrength * 2, 3.2, 0.2, state.trail.length > 0 || state.flares.length > 0 ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const updateTrail = (dt: number) => {
      const wanted = state.inside && s.mouseStrength > 0;
      state.presence += ((wanted ? 1 : 0) - state.presence) * (1 - Math.exp(-dt / 0.25));
      state.trail = state.trail.filter((point) => point.live || state.clock - point.time < TRAIL_SECONDS);
      const head = state.trail[0];
      if (!wanted) { if (head?.live) head.live = false; return state.trail.length > 0; }
      if (!head?.live) {
        state.trail.unshift({ at: [...state.pointer], time: state.clock, arrive: state.clock, weight: state.presence, live: true });
      } else {
        if (head.at[0] !== state.pointer[0] || head.at[1] !== state.pointer[1]) {
          const last = state.trail[1];
          const gap = last ? Math.hypot(last.at[0]! - head.at[0]!, last.at[1]! - head.at[1]!) : Infinity;
          const settled = state.clock - head.arrive > SAMPLE_SECONDS;
          if (gap > 0.004 && (!last || settled || state.clock - last.time >= SAMPLE_SECONDS)) state.trail.splice(1, 0, { ...head, at: [...head.at], time: state.clock, live: false });
          head.at = [...state.pointer];
          head.arrive = state.clock;
        }
        head.time = state.clock;
        head.weight = state.presence;
      }
      if (state.trail.length > TRAIL) state.trail.length = TRAIL;
      return state.trail.length > 0;
    };

    const tick = (now: number) => {
      state.raf = requestAnimationFrame(tick);
      if (!state.visible || document.hidden) { state.last = now; return; }
      const dt = state.last ? Math.min((now - state.last) / 1000, 0.1) : 0;
      state.last = now;
      const reduced = prefersReduced();
      state.clock += dt;
      if (state.introAt < 0) state.introAt = state.clock;
      if (!reduced) state.time += dt * s.speed;
      const leaning = state.inside && !reduced;
      const goalX = leaning ? (state.pointer[0]! - 0.5) * s.drift * 2 : 0, goalY = leaning ? (0.5 - state.pointer[1]!) * s.drift * 2 : 0;
      const ease = 1 - Math.exp(-dt / 0.33);
      state.drift[0]! += (goalX - state.drift[0]!) * ease;
      state.drift[1]! += (goalY - state.drift[1]!) * ease;
      const drifting = Math.abs(goalX - state.drift[0]!) + Math.abs(goalY - state.drift[1]!) > 0.0005;
      const heating = updateTrail(dt);
      state.flares = state.flares.filter((flare) => state.clock - flare.time < FLARE_SECONDS);
      const transient = heating || drifting || state.flares.length > 0 || introProgress(reduced) < 1;
      if (transient || !reduced) state.quiet = 0; else state.quiet += 1;
      if (state.quiet > 3) return; // still: the last frame stands
      resize();
      render(reduced);
    };

    // the pointer, read from the window: the words above the canvas take its events
    const local = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      return { x: (event.clientX - rect.left) / Math.max(rect.width, 1), y: (event.clientY - rect.top) / Math.max(rect.height, 1), inside: event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom };
    };
    const onMove = (event: PointerEvent) => { const point = local(event); state.inside = point.inside; if (point.inside) state.pointer = [point.x, point.y]; };
    const onLeave = () => { state.inside = false; };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || prefersReduced()) return;
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select, label, [role="button"]')) return;
      const point = local(event);
      if (!point.inside) return;
      state.flares.push({ at: [point.x, point.y], time: state.clock });
      if (state.flares.length > MAX_FLARES) state.flares.shift();
    };
    const visibility = new IntersectionObserver((entries) => { state.visible = entries.some((entry) => entry.isIntersecting); });
    visibility.observe(container);
    const sizes = new ResizeObserver(() => { state.quiet = 0; });
    sizes.observe(container);
    resize();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    document.documentElement.addEventListener("pointerleave", onLeave);
    state.raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(state.raf);
      visibility.disconnect();
      sizes.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);
  return <div ref={box} aria-hidden className={`pointer-events-none overflow-hidden ${className}`} />;
}
