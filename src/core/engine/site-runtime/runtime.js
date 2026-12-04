(function () {
  "use strict";
  // Pantara's site runtime: the landing's motion driven only by .k-* classes; no network, no navigation, no markup from the page.
  var W = window, D = document, M = Math, NOW = function () { return performance.now(); };
  var EA = "cubic-bezier(.16,1,.3,1)", EB = "cubic-bezier(.76,0,.24,1)";
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var num = function (v, d) { v = parseFloat(v); return isFinite(v) ? v : d; };
  var Ep = Element.prototype, Dp = Document.prototype;
  var meth = function (o, n) { var f = o[n]; return function (t) { return f.apply(t, Array.prototype.slice.call(arguments, 1)); }; };
  var getter = function (o, n) { return Object.getOwnPropertyDescriptor(o, n).get; };
  var qsa = meth(Dp, "querySelectorAll"), qs = meth(Ep, "querySelector"), qsaIn = meth(Ep, "querySelectorAll"), gid = meth(Dp, "getElementById");
  var mk = meth(Dp, "createElement"), txt = meth(Dp, "createTextNode"), near = meth(Ep, "closest"), rect = meth(Ep, "getBoundingClientRect");
  var add = meth(Node.prototype, "appendChild"), put = meth(Node.prototype, "insertBefore"), del = meth(Ep, "remove"), dup = meth(Node.prototype, "cloneNode"), attr = meth(Ep, "getAttribute");
  var animate = meth(Ep, "animate"), listen = function (t, n, f, o) { EventTarget.prototype.addEventListener.call(t, n, f, o); };
  var gCL = getter(Ep, "classList"), gST = getter(HTMLElement.prototype, "style"), gTC = getter(Node.prototype, "textContent");
  var cls = function (e, add_, c) { try { var l = gCL.call(e); if (add_ > 0) l.add(c); else if (add_ < 0) l.remove(c); else return l.contains(c); } catch (x) { /* a node that cannot hold a class */ } };
  var sty = function (e) { return gST.call(e); };
  var arr = function (x) { return Array.prototype.slice.call(x); };
  var all = function (s) { return arr(qsa(D, s)); };
  var qsD = meth(Dp, "querySelector"), first = function (s) { return qsD(D, s); };
  var mm = function (q) { return W.matchMedia(q).matches; };
  var sy = function () { return W.pageYOffset; };
  var safe = function (f) { try { f(); } catch (x) { /* one piece failing leaves the CSS page */ } };
  if (mm("(prefers-reduced-motion: reduce)")) return;

  // ---- the one loop: every piece ticks here, and only while it has something to draw
  // it sleeps unless a piece is on screen or something just happened
  var tickers = [], flags = [], last = NOW(), until = NOW() + 1500, running = false;
  // at most three moving: scroll-linked pieces first, then by priority; headings are free (B5)
  var anyOn = function () { for (var i = 0; i < flags.length; i++) if (flags[i].ok) return true; return false; };
  var budget = function () { var vs = flags.filter(function (f) { return f.on && f.p >= 0; }).sort(function (a, b) { return a.p - b.p; }); flags.forEach(function (f) { f.ok = f.on && f.p < 0; }); vs.forEach(function (f, i) { f.ok = i < 3; }); };
  var Y = 0, fr = 0, Yf, geo = new Map(), VT = W.ViewTimeline;
  var yv = function () { if (Yf != fr) { Yf = fr; Y = sy(); } return Y; };
  var FO = function (h) { return { timeline: new ViewTimeline({ subject: h }), rangeStart: "cover 12vh", rangeEnd: "cover calc(100% - 42vh)", fill: "both" }; };
  if (VT) try { animate(D.body, [], FO(D.body)).cancel(); } catch (x) { VT = 0; }
  var ws = function (e, k, v) { v += ""; var c = e._k || (e._k = {}); if (c[k] != v) { c[k] = v; sty(e).setProperty(k, v); } };
  var loop = function (t) {
    var dt = M.min((t - last) / 1000, 0.1); last = t; budget(); fr++;
    for (var i = 0; i < tickers.length; i++) safe(function () { tickers[i](t, dt); });
    if (anyOn() || t < until) W.requestAnimationFrame(loop); else running = false;
  };
  var wake = function () { until = NOW() + 1500; if (!running) { running = true; last = NOW(); W.requestAnimationFrame(loop); } };
  var onTick = function (f) { tickers.push(f); };
  var vis = function (el, p) { var f = { on: false, ok: false, p: p || 0 }, io = new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) f.on = es[i].isIntersecting; wake(); }); io.observe(el); flags.push(f); return f; };
  listen(W, "scroll", wake, { passive: true }); listen(W, "pointermove", wake, { passive: true }); listen(W, "resize", wake); new ResizeObserver(function () { geo = new Map(); }).observe(D.body);

  // scroll position where edge e of el meets window fraction f (framer's useScroll offset)
  var at = function (el, e, f) { var g = geo.get(el), r; if (!g) geo.set(el, g = [(r = rect(el)).top + sy(), r.height]); return g[0] + e * g[1] - f * W.innerHeight; };
  var prog = function (el, e1, f1, e2, f2) { var a = at(el, e1, f1), b = at(el, e2, f2); return clamp((yv() - a) / ((b - a) || 1), 0, 1); };
  var spring = function (k, c, m) { var s = { x: 0, v: 0, to: 0 }; s.step = function (dt) { var a = (-k * (s.x - s.to) - c * s.v) / m; s.v += a * dt; s.x += s.v * dt; return s.x; }; return s; };

  var nav = first(".k-nav"), nh = 0, navH = function () { return nav ? nh || (nh = rect(nav).height) : 0; };
  var menu = first(".k-menu");

  // ---- anchors stay native (CSS smooth scroll), so :target and the address work; the phone menu closes on a pick (owner 2026-12-02)
  listen(D, "click", function (e) { var a = e.target && near(e.target, "a"), h = a && attr(a, "href"); if (menu && h && /^#[\w-]+$/.test(h)) menu.open = false; });
  sty(D.documentElement).scrollBehavior = "smooth";

  // ---- the page's frame: the bar turns light or dark with what is under it (Nav.tsx)
  safe(function () {
    if (!nav) return;
    var q = 0;
    var read = function () { q = 0; var els = D.elementsFromPoint(W.innerWidth / 2, navH() + 4), under = null; for (var i = 0; i < els.length; i++) if (!near(els[i], ".k-nav")) { under = els[i]; break; } cls(nav, near(under || D.body, ".k-film,.k-hero,.k-room,.k-plane") ? -1 : 1, "k-light"); };
    var ask = function () { q = 1; wake(); };
    onTick(function () { if (q) read(); });
    listen(W, "scroll", ask, { passive: true }); listen(W, "resize", function () { nh = 0; ask(); }); ask();
  });

  // ---- colours, read as computed values and clamped
  var page = first(".k-page") || D.body, cs = W.getComputedStyle(page);
  var swatch = (function () { var c = mk(D, "canvas"); c.width = c.height = 1; return c.getContext("2d", { willReadFrequently: true }); })();
  var rgb = function (name, d) { var v = cs.getPropertyValue(name).trim(); if (!v || !swatch) return d; swatch.fillStyle = "#010203"; swatch.fillStyle = v; swatch.clearRect(0, 0, 1, 1); swatch.fillRect(0, 0, 1, 1); var p = swatch.getImageData(0, 0, 1, 1).data; return [p[0] / 255, p[1] / 255, p[2] / 255]; };
  var mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  var calm = num(cs.getPropertyValue("--k-display-weight"), 800) <= 650;

  // ---- the opening (owner 2026-12-02): the slab rises and settles, the logo fades in whole, the words read by 1.2s
  var film = first(".k-film"), open = !film && first(".k-open"), hero = film || open, mark = film && qs(film, ".k-film-mark");
  var filmDone = !(film && cls(film, 0, "k-film-pre")) && !open;
  safe(function () {
    if (!hero) return;
    cls(hero, -1, "k-film-pre");
    var lines = arr(qsaIn(hero, ".k-rise > span > span")), anims = hero.getAnimations({ subtree: true });
    for (var i = 0; i < anims.length; i++) if (W.CSSAnimation && anims[i] instanceof W.CSSAnimation && anims[i].animationName !== "k-float") anims[i].cancel();
    if (filmDone) return;
    lines.forEach(function (l, i) { animate(l, [{ transform: "translateY(110%)" }, { transform: "none" }], { duration: 850, easing: EA, delay: 100 + i * 80, fill: "backwards" }); });
    var kids = [];
    arr(hero.children).forEach(function (c) { if (cls(c, 0, "k-film-mark") || cls(c, 0, "k-ground") || qs(c, ".k-rise") || c.tagName === "H1") return; if (qs(c, ".k-lead")) kids.push.apply(kids, arr(c.children)); else kids.push(c); });
    kids.forEach(function (c, i) { animate(c, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 750, easing: EA, delay: 350 + M.min(i, 1) * 150, fill: "backwards" }); });
    var slab = null;
    if (mark) {
      slab = animate(mark, [{ opacity: 0, transform: "translateY(calc(var(--u) * 48))" }, { opacity: 1, transform: "none" }], { duration: 900, easing: EA, fill: "backwards" });
      if (mark.firstElementChild) animate(mark.firstElementChild, [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }], { duration: 800, easing: EA, delay: 200, fill: "backwards" });
    }
    if (slab) slab.onfinish = function () { filmDone = true; }; else filmDone = true;
  });

  // ---- the hero leaving (Hero.tsx:63): the room draws in to the margins, its words drift away
  safe(function () {
    var h = film || first(".k-open") || first(".k-hero"); if (!h) return; // the bleed hero's photo stays, only its words drift (ADR-028)
    var kids = arr(h.children).filter(function (c) { return !cls(c, 0, "k-ground") && !cls(c, 0, "k-film-mark") && !cls(c, 0, "k-shot"); });
    var drawn = -1;
    onTick(function () {
      var v = clamp(yv() / M.max(1, W.innerHeight), 0, 1); if (v === drawn) return; drawn = v;
      if (film) sty(h).clipPath = v > 0 ? "inset(0px calc(var(--g) * " + v.toFixed(4) + ") 0px round calc(var(--u) * " + (v * 64).toFixed(2) + "))" : "";
      kids.forEach(function (c) { ws(c, "transform", v > 0 ? "translateY(" + (v * 32).toFixed(2) + "%)" : ""); ws(c, "opacity", v > 0 ? clamp(1 - v / 0.75, 0, 1) : ""); });
    });
  });

  // ---- the molten ground (MoltenMetal.tsx): one WebGL2 context, dpr <= 1.25, only on screen, a still where it cannot keep up
  var VERT = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = "#version 300 es\nprecision highp float;uniform vec2 R;uniform float T,K,Sc,Dt,Gl,Th,Sw,Fo,Bp,Br,Ba,Gr,Op;uniform vec2 Of,Dr;uniform vec3 C[4];uniform vec3 Rv;uniform vec4 Tr[10];uniform int Tn;uniform vec4 Fl[4];uniform int Fn;uniform int Md;out vec4 o;" +
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    /* Vanta.js (Fog, Cells), MIT License: Copyright 2020 Teng Bao Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
    // Fog and Cells: ported from Vanta.js 0.5.24 (Copyright 2020 Teng Bao, MIT, notice above), Fog after Patricio Gonzalez Vivo's Book of Shaders 13; the brand's ramp in C (owner 2026-12-03)
    "float fr(vec2 s){return fract(sin(dot(s,vec2(.129898,.78233)))*437.585453123);}" +
    "float fn(vec2 s){vec2 i=floor(s),f=fract(s);float a=fr(i),b=fr(i+vec2(1,0)),c=fr(i+vec2(0,1)),d=fr(i+1.);vec2 u=f*f*(3.-2.*f);return mix(a,b,u.x)+(c-a)*u.y*(1.-u.x)+(d-b)*u.x*u.y;}" +
    "float ff(vec2 s){float v=0.,a=.6;mat2 r=mat2(cos(.5),sin(.5),-sin(.5),cos(.5));for(int i=0;i<6;i++){v+=a*fn(s);s=r*s*2.+100.;a*=.4;}return v;}" +
    "vec3 fog(vec2 fc,float t){vec2 st=fc/R*3.;st.x*=.7*R.x/R.y;vec2 q=vec2(ff(st),ff(st+1.));vec2 r=vec2(ff(st+q+vec2(1.7,9.2)+.15*t),ff(st+q+vec2(8.3,2.8)+.126*t));float f=ff(st+r);" +
    "vec3 c=mix(C[0],C[1],clamp(f*f*4.,0.,1.));c=mix(c,C[2],clamp(length(q),0.,1.));c=mix(c,C[3],clamp(length(r.x),0.,1.));return mix(C[0],c,f*f*f+.6*f*f+.5*f);}" +
    "float l2(vec2 p){return dot(p,p);}float cn(vec2 p){return fract(sin(fract(sin(p.x)*43.13311)+p.y)*31.0011);}" +
    "float wo(vec2 p,float t,vec2 uv){float d=1e30;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 tp=floor(p)+vec2(x,y);d=min(d,l2(p-tp-vec2(cn(tp))));}return 3.*exp(-4.*abs(2.*d-1.+.15*sin(t*2.+10.*(uv.x-uv.y))));}" +
    "vec3 cells(vec2 fc,float t){vec2 uv=fc/R,p=fc/1500.;float v=sqrt(sqrt(sqrt(1.1*wo(p*5.+.3+t*.0525,t,uv)*sqrt(wo(p*33.3+.3-t*.15,t,uv))*sqrt(sqrt(wo(p*-10.+9.3,t,uv))))));v*=exp(-l2(abs(.7*uv-1.)));" +
    "return clamp(C[0]+.75*pow(v,1.-v)*(C[2]*(1.-v)+C[3]*pow(v,.5-v)),0.,1.);}" +
    "vec3 pal(float g){float t=g<Ba?.5*g/Ba:.5+.5*(g-Ba)/(1.-Ba);float s=t*3.;int i=int(min(floor(s),2.));return mix(C[i],C[i+1],smoothstep(0.,1.,s-float(i)));}" +
    "float wm(float a,float w,vec2 d){float l=clamp(a/.9,0.,1.);vec2 s=d/(.2*(1.+.8*l));return w*(1.-l)*(1.-l)*exp(-dot(s,s));}" +
    "float th(vec2 q){float m=0.;for(int k=0;k<10;k++){if(k>=Tn)break;vec4 a=Tr[k];m=max(m,wm(a.z,a.w,q-a.xy));}return m;}" +
    "float fh(vec2 q){float m=0.;for(int k=0;k<4;k++){if(k>=Fn)break;vec4 f=Fl[k];float l=clamp(f.z/1.8,0.,1.);float r=1.-exp(-f.z/.07);float fa=exp(-3.*l)*(1.-l)*(1.-l);vec2 d=(q-f.xy)/(.2*(.9+1.6*sqrt(l)));m+=r*fa*exp(-dot(d,d));}return m;}" +
    "void main(){float time=T;vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;if(Md>0){vec3 c=Md==1?fog(gl_FragCoord.xy,K*.6):cells(gl_FragCoord.xy,K*.6);float nz=h(gl_FragCoord.xy+fract(K)*97.)-.5;float a=smoothstep(0.,1.,Rv.z)*Op;o=vec4(clamp(c+nz*Gr*.5,0.,1.)*a,a);return;}vec2 q=uv-Of;vec2 p=Sc*q-.5;p+=Dr;float he=th(uv)*1.0,fl=fh(uv)*3.2;float pw=Th*(1.+(he+fl)*.45);vec2 i=p;float c=0.,bl=0.;float r=length(p+vec2(sin(time),sin(time*.3+5.))*.5);float d=length(p);float rot=d+time+p.x*Sw;float cr=cos(rot);mat2 w=mat2(cos(rot-sin(time/5.)),sin(rot),-sin(cr-time),cr)*Fo;" +
    "for(float n=0.;n<8.;n++){if(n>=ceil(Dt))break;p*=w;float t=r-time/(n+3.);i-=p+vec2(cos(t-i.x-r)+sin(t+i.y),sin(t-i.y)+cos(t+i.x)+r);float l=length(vec2(sin(i.x+t),cos(i.y+t)));float fp=.5*length(vec2(dFdx(l),dFdy(l)));l=sqrt(l*l+fp*fp);float wt=clamp(Dt-n,0.,1.);c+=wt*Gl/(pw==1.?l:pow(max(l,1e-6),pw));if(Rv.y>.5)bl+=wt*Gl/sqrt(l*l+.0025);}" +
    "c/=6.;c*=1.+he*.25+fl*.6;float rev=1.,fr=0.;if(Rv.y>.5){float lv=log(max(bl/6.,1e-5))-Rv.x;rev=smoothstep(-1.,1.,lv)*smoothstep(0.,.08,Rv.z);fr=.2*exp(-lv*lv*1.5)*smoothstep(-2.6,-.6,Rv.x);}" +
    "float g=clamp(max(c-Bp,0.)*Br+fr,0.,1.);vec3 col=pal(g);float nz=h(gl_FragCoord.xy+fract(K)*97.)-.5;float a=g+nz*Gr;a=clamp(a+nz/255.,0.,1.)*rev*Op;o=vec4(col*a,a);}";
  safe(function () {
    // one canvas, moved to whichever of the first screen and the last room is on screen (E1)
    var MD = cls(page, 0, "k-ground-fog") ? 1 : cls(page, 0, "k-ground-cells") ? 2 : 0; if (cls(page, 0, "k-ground-none")) return; // the ground the brand's card names
    var rooms = all(".k-room"), HOSTS = [hero, rooms[rooms.length - 1]].filter(Boolean), host = null; if (!HOSTS.length || !W.WebGL2RenderingContext) return;
    var cv = mk(D, "canvas"); cv.className = "k-ground"; cv.setAttribute("aria-hidden", "true");
    var gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) return;
    var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG), pr = gl.createProgram();
    if (!vs || !fs) return;
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr); cls(cv, 1, "k-on"); // drawn only after the film, its 2.4s intro the fade (a CSS fade stalled the page 3s)
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao); var bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var U = {}; "R T K Sc Dt Gl Th Sw Fo Bp Br Ba Gr Op Of Dr C Rv Tr Tn Fl Fn Md".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    // one hue: room ramp, or on a light page ground, tint and accent (SCORE-1 #4)
    var ac = rgb("--k-accent", [0.4, 0.4, 0.4]), g0 = rgb("--k-ground", [1, 1, 1]), t0 = rgb("--k-tint", g0), r0 = rgb("--k-room", [0, 0, 0]), r1 = rgb("--k-room-2", r0);
    var pack = function (p) { var c = new Float32Array(12); p.forEach(function (x, i) { c.set(x, i * 3); }); return c; };
    var LIGHT = pack([g0, t0, mix(t0, ac, 0.55), mix(g0, ac, 0.85)]), DARK = pack([r0, r1, mix(r1, ac, calm ? 0.35 : 0.55), mix(r1, ac, calm ? 0.55 : 0.85)]), cd = DARK, light = false;
    var S = calm ? { speed: 0.15, glow: 1.1, br: 1.1, bal: 0.5 } : { speed: 0.3, glow: 1.6, br: 1.15, bal: 0.5 };
    var st = { w: 1, h: 1, time: 0.4, clock: 0, intro: -1, inside: false, trail: [], flares: [], ptr: [0.5, 0.5], drift: [0, 0], frames: 0, acc: 0, lastT: 0, rz: 0, bad: 0, good: 0 };
    listen(W, "resize", function () { st.rz = NOW(); st.cw = 0; }); listen(W, "scroll", function () { st.sc = NOW(); }, { passive: true });
    var ons = HOSTS.map(function (h) { return vis(h, 1); }), td = new Float32Array(40), fd = new Float32Array(16);
    var kill = function () { st.dead = true; var i = tickers.indexOf(draw); if (i >= 0) tickers.splice(i, 1); del(cv); ons.forEach(function (f) { flags.splice(flags.indexOf(f), 1); }); };
    listen(cv, "webglcontextlost", kill);
    var toV = function (x, y) { return [(x - 0.5) * (st.w / M.max(st.h, 1)), 0.5 - y]; };
    var loc = function (e) { var r = rect(host || HOSTS[0]); return { x: (e.clientX - r.left) / M.max(r.width, 1), y: (e.clientY - r.top) / M.max(r.height, 1), in: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom }; };
    var fine = mm("(hover: hover) and (pointer: fine)");
    if (fine && !calm) {
      listen(W, "pointermove", function (e) { var p = loc(e); st.inside = p.in; if (p.in) { st.ptr = [p.x, p.y]; var l = st.trail[0]; if (!l || st.clock - l.t > 0.06) { st.trail.unshift({ x: p.x, y: p.y, t: st.clock }); if (st.trail.length > 10) st.trail.length = 10; } } }, { passive: true });
      listen(W, "pointerdown", function (e) { if (e.button !== 0 || near(e.target, "a,button,input,textarea,select,label,[role=button]")) return; var p = loc(e); if (p.in) { st.flares.push({ x: p.x, y: p.y, t: st.clock }); if (st.flares.length > 4) st.flares.shift(); } });
    }
    var draw = function (t, dt) {
      var hh = ons[0].ok ? HOSTS[0] : ons[1] && ons[1].ok ? HOSTS[1] : null;
      if (st.dead || !hh || D.hidden || !filmDone || NOW() - st.sc < 150) { st.lastT = 0; return; }
      // frame budget: drawn frames, 1 s past a start or resize; three seconds under 30 fps: a still (E5)
      if (st.lastT && !st.kept && t - st.rz > 1e3) { st.frames++; if ((st.acc += t - st.lastT) >= 1e3) { if (st.acc / st.frames < 33) { st.bad = 0; st.kept = ++st.good > 2; } else if ((st.bad += M.floor(st.acc / 1e3)) > 2) return kill(); st.acc = st.frames = 0; } }
      st.lastT = t;
      if (hh !== host) { host = hh; st.rz = t; light = !!open && host === open; cd = light ? LIGHT : DARK; st.intro = -1; st.w = st.cw = 0; sty(cv).cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:" + (host !== hero ? -2 : 0); add(host, cv); }
      st.clock += dt; if (st.intro < 0) st.intro = st.clock; st.time += dt * S.speed;
      var rat = M.min(W.devicePixelRatio || 1, 1.25), cw = st.cw || (st.cw = host.clientWidth, st.ch = host.clientHeight), ch = st.ch; if (cw * ch * rat * rat > 1.4e6) rat = M.sqrt(1.4e6 / (cw * ch));
      var w = M.max(1, M.round(cw * rat)), h = M.max(1, M.round(ch * rat)); if (w !== st.w || h !== st.h) { st.w = w; st.h = h; cv.width = w; cv.height = h; }
      var gx = st.inside ? (st.ptr[0] - 0.5) * 0.6 : 0, gy = st.inside ? (0.5 - st.ptr[1]) * 0.6 : 0, e = 1 - M.exp(-dt / 0.33);
      st.drift[0] += (gx - st.drift[0]) * e; st.drift[1] += (gy - st.drift[1]) * e;
      st.trail = st.trail.filter(function (p) { return st.clock - p.t < 0.9; }); st.flares = st.flares.filter(function (f) { return st.clock - f.t < 1.8; });
      var pg = clamp((st.clock - st.intro) / 2.4, 0, 1), asp = w / M.max(h, 1);
      gl.viewport(0, 0, w, h); gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, st.time); gl.uniform1f(U.K, st.clock); gl.uniform1f(U.Sc, 4); gl.uniform1f(U.Dt, 3); gl.uniform1f(U.Gl, S.glow * 0.2); gl.uniform1f(U.Th, 1); gl.uniform1f(U.Sw, 1); gl.uniform1f(U.Fo, -0.2);
      gl.uniform1f(U.Bp, 0.05); gl.uniform1f(U.Br, S.br); gl.uniform1f(U.Ba, S.bal); gl.uniform1f(U.Gr, 0.04); gl.uniform1f(U.Op, light ? 0.85 : 0.9); gl.uniform2f(U.Of, 0, -0.08); gl.uniform2f(U.Dr, st.drift[0], st.drift[1]);
      gl.uniform3fv(U.C, cd); gl.uniform1i(U.Md, MD); gl.uniform3f(U.Rv, M.log(1.6) + M.log(0.01 / 1.6) * pg, pg < 1 ? 1 : 0, pg);
      td.fill(0); st.trail.forEach(function (p, i) { var v = toV(p.x, p.y); td.set([v[0], v[1], st.clock - p.t, 1], i * 4); }); gl.uniform4fv(U.Tr, td); gl.uniform1i(U.Tn, st.trail.length);
      fd.fill(0); st.flares.forEach(function (f, i) { var v = toV(f.x, f.y); fd.set([v[0], v[1], st.clock - f.t, 1], i * 4); }); gl.uniform4fv(U.Fl, fd); gl.uniform1i(U.Fn, st.flares.length);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    onTick(draw);
  });

  // ---- fill headings (Bits.tsx Fill: spring 140/30/.35, start 88% to end 42%, span .3); every kind brightens word by word, colour only: glyphs never move (owner 2026-12-02)
  safe(function () {
    all(".k-fill").forEach(function (h) {
      var ON = "var(--k-fill-on, var(--k-ink))", DIM = "color-mix(in srgb, " + ON + " 50%, transparent)";
      var words = (gTC.call(h) || "").split(/\s+/).filter(Boolean), spans = [];
      if (!words.length || words.length > 80) return;
      h.textContent = "";
      words.forEach(function (w, i) { var s = mk(D, "span"); add(s, txt(D, w)); add(h, s); if (i < words.length - 1) add(h, txt(D, " ")); spans.push(s); });
      // whole by 60% of its range, so a stop mid-section never leaves it half grey (review 2026-12-03)
      // drawn at once, outside the budget: a heading left whole until its first tick flashed on iOS (owner 2026-12-02)
      cls(h, 1, "k-js"); var sp = spring(140, 30, 0.35), v, n = words.length;
      var look = function (x) { return { color: x < 0.5 ? "color-mix(in srgb, var(--k-accent) " + (x * 200).toFixed(0) + "%, " + DIM + ")" : "color-mix(in srgb, " + ON + " " + ((x - 0.5) * 200).toFixed(0) + "%, var(--k-accent))" }; };
      var key = function (x, o) { var k = look(x); k.offset = o; return k; };
      if (VT) return spans.forEach(function (s, i) { var a = i / M.max(1, n - 1) * 0.4; animate(s, [key(0, 0), key(0, a), key(0.5, a + 0.1), key(1, a + 0.2), key(1, 1)], FO(h)); });
      v = vis(h, -1); var lit = false, io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { lit = true; io.disconnect(); } }, { rootMargin: "0px 0px -15% 0px" }); io.observe(h);
      var draw = function (dt) {
        sp.to = lit ? 1 : 0; var p = sp.step(dt); // filled once as it comes in where scroll timelines are missing: a phone stop never leaves it grey (review 2026-12-03)
        spans.forEach(function (s, i) { var x = M.round(clamp((p - (i / M.max(1, n - 1)) * 0.4) / 0.2, 0, 1) * 100) / 100, o = look(x); for (var k in o) ws(s, k, o[k]); });
      };
      sp.x = 0; draw(0); onTick(function (t, dt) { if (v.ok) draw(dt); });
    });
  });

  // ---- line rises where there are no scroll timelines: 110% to 0, .11 apart
  safe(function () {
    if (VT) return;
    all(".k-rise").forEach(function (h) {
      if (near(h, ".k-film,.k-open,.k-hero")) return;
      // played once as it comes in, so a visitor who stops scrolling never sees a line half up (review 2026-12-03)
      var lines = arr(qsaIn(h, "span > span")); if (!lines.length || rect(h).top < W.innerHeight) return;
      var as = lines.map(function (l, i) { var a = animate(l, [{ transform: "translateY(110%)" }, { transform: "none" }], { duration: 950, easing: EA, delay: i * 110, fill: "both" }); a.pause(); return a; });
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); as.forEach(function (a) { a.play(); }); } }, { rootMargin: "0px 0px -10% 0px" }); io.observe(h);
    });
  });

  // ---- cards and photos come in once (owner 2026-12-03); by observer, not view(): an overflow:hidden parent stalls a view timeline
  safe(function () {
    var vh = W.innerHeight, io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target._a.play(); }); }, { rootMargin: "0px 0px -12% 0px" });
    all(".k-grid:not(.k-index *, .k-film *, .k-open *) > :not(.k-rise):not(.k-fill), .k-shot:not(.k-parallax, .k-reveal) > img").forEach(function (el) {
      if (rect(el).top < vh) return; var img = el.tagName === "IMG";
      el._a = animate(el, img ? [{ scale: "1.12" }, { scale: "1" }] : [{ opacity: 0, translate: "0 calc(var(--u) * 24)" }, { opacity: 1, translate: "0 0" }], { duration: img ? 1400 : 850, easing: EA, delay: img ? 0 : M.min(Array.prototype.indexOf.call(el.parentNode.children, el), 3) * 90, fill: "both" });
      el._a.pause(); io.observe(el);
    });
  });

  // ---- the room opening from a card at the top (Finale.tsx:40), and its solids (Finale.tsx:19-33)
  safe(function () {
    all(".k-room").forEach(function (r) {
      var prev = r.previousElementSibling; if (cls(r, 0, "k-foot") || r.tagName === "FOOTER" || (prev && cls(prev, 0, "k-room"))) return; // a footer never scrolls far enough to open, and a room after a room is already open (review 2026-12-03)
      cls(r, 1, "k-js"); var clip = function (k) { var rr = (k * 64).toFixed(2); return "inset(0px calc(var(--g) * " + k.toFixed(4) + ") 0px round calc(var(--u) * " + rr + ") calc(var(--u) * " + rr + ") 0px 0px)"; };
      if (VT) return animate(r, [{ clipPath: clip(1) }, { clipPath: clip(0) }], { timeline: new ViewTimeline({ subject: r }), rangeStart: "entry 0%", rangeEnd: "entry 100%", fill: "backwards" });
      var v = vis(r);
      onTick(function () { if (!v.ok) return; var p = Math.max(prog(r, 0, 1, 0, 0), prog(r, 0, 1, 1, 1)); ws(r, "clip-path", p >= 1 ? "" : clip(1 - p)); });
    });
    // solids only where the page placed them: never added as decoration (owner 2026-12-02: cubes on a coffee site read as irrelevant)
    var DEPTH = [0.2, 0.37, 0.55, 0.75], BOB = [7, 8.5, 6.2, 9], fin = all(".k-room").pop();
    if (fin) { sty(fin).isolation = "isolate"; if (W.getComputedStyle(fin).position === "static") sty(fin).position = "relative"; }
    var hs = [], hf = [];
    all(".k-block3").forEach(function (b) {
      var host = near(b, ".k-room,.k-plane,section,.k-page") || D.body, k = hs.indexOf(host); if (k < 0) { k = hs.push(host) - 1; hf.push(vis(host, 4)); }
      var v = hf[k], i = Array.prototype.indexOf.call(qsaIn(host, ".k-block3"), b) % 4, d = DEPTH[i], spin = i % 2 ? -1 : 1; cls(b, 1, "k-js");
      onTick(function (t) { if (!v.ok) return; var p = prog(host, 0, 1, 1, 0), bob = (1 - M.cos(t / 1000 / BOB[i] * 6.2832)) / 2;
        ws(b, "transform", "perspective(calc(var(--u) * 800)) translateY(calc(" + (d * (240 - 480 * p)).toFixed(1) + "% + var(--u) * " + (-18 * bob).toFixed(2) + ")) rotateX(" + (-30 + 190 * spin * p).toFixed(1) + "deg) rotateY(" + (40 + 220 * spin * p).toFixed(1) + "deg)"); });
    });
  });

  // ---- the band (Marquee.tsx): two copies a row, 2.4%/s, quicker with the scroll and turning with it
  safe(function () {
    all(".k-band").forEach(function (band) {
      var rows = arr(qsaIn(band, "p")), v = vis(band, 2), x = rows.map(function () { return -25; }), way = 1, py = sy(), pace = 0;
      rows.forEach(function (p) { var kids = arr(p.children); kids.forEach(function (k) { var c = dup(k, true); cls(c, 1, "k-twin"); add(p, c); }); cls(p, 1, "k-js"); });
      onTick(function (t, dt) {
        if (!v.ok) return; var vel = dt ? (yv() - py) / dt : 0; py = Y; pace += (vel - pace) * (1 - M.exp(-dt / 0.12)); var b = clamp(pace / 1800 * 6, -6, 6); if (b < -0.05) way = -1; else if (b > 0.05) way = 1;
        rows.forEach(function (p, i) { var speed = i % 2 ? 2.4 : -2.4; x[i] += way * speed * (1 + M.abs(b)) * dt; x[i] = x[i] - (M.floor(x[i] / 50) + 1) * 50; sty(p).transform = "translateX(" + x[i].toFixed(3) + "%)"; });
      });
    });
  });

  // ---- the pinned story (HowItWorks.tsx): the stage stays, its steps lit in turn, its panel flat (tilted photos aliased, review 2026-12-03)
  safe(function () {
    all(".k-pin").forEach(function (pin) {
      var steps = arr(qsaIn(pin, ".k-pin-steps > li")), slides = arr(qsaIn(pin, ".k-pin-slide"));
      if (steps.length < 2 || !mm("(min-width: 768px)")) return;
      sty(pin).setProperty("--k-n", String(steps.length)); cls(pin, 1, "k-live");
      var sp = spring(110, 26, 0.35), v = vis(pin), cur = -1, AT = steps.length === 4 ? [0, 0.2, 0.42, 0.66] : steps.map(function (s, i) { return i / steps.length; });
      onTick(function (t, dt) {
        if (!v.ok) return; sp.to = prog(pin, 0, 0, 1, 1); var q = sp.step(dt), s = 0; for (var i = 0; i < AT.length; i++) if (q >= AT[i]) s = i;
        ws(pin, "--k-p", clamp(q, 0, 1).toFixed(3));
        if (s !== cur) { cur = s; steps.forEach(function (e, i) { cls(e, i === s ? 1 : -1, "k-on"); }); slides.forEach(function (e, i) { cls(e, i === s ? 1 : -1, "k-on"); }); }
      });
    });
  });

  // ---- the deck (AiWork.tsx): fanned in 3D on scroll (spring 70/20/.6); the hovered card rises, its neighbours lean (260/26/.6)
  safe(function () {
    all(".k-deck").forEach(function (d) {
      var cards = arr(d.children), n = cards.length; if (n < 3 || n > 8) return;
      d.setAttribute("tabindex", "0"); // the swipe row is a scroll region a keyboard can reach
      if (n > 4 || !mm("(min-width: 1180px)")) return; // side by side, never over a title: four fit from 1180px (owner 2026-12-02)
      cls(d, 1, "k-live"); var sp = spring(70, 20, 0.6), v = vis(d), hover = null;
      var S = cards.map(function () { var s_ = { push: spring(260, 26, 0.6), lift: spring(260, 26, 0.6), grow: spring(260, 26, 0.6), level: spring(260, 26, 0.6) }; s_.grow.x = s_.grow.to = 1; return s_; });
      cards.forEach(function (c, i) { listen(c, "pointerenter", function () { hover = i; }); }); listen(d, "pointerleave", function () { hover = null; });
      onTick(function (t, dt) {
        if (!v.ok) return; sp.to = prog(d, 0, 1, 0.5, 0.5); var p = clamp(sp.step(dt), 0, 1);
        cards.forEach(function (c, i) {
          var s_ = S[i], on = hover === i, k = i - (n - 1) / 2;
          s_.push.to = hover === null || on ? 0 : (i > hover ? 1 : -1) * (14 / M.sqrt(M.abs(i - hover))); s_.lift.to = on ? -9 : 0; s_.grow.to = on ? 1.05 : hover === null ? 1 : 0.97; s_.level.to = on ? 1 : 0;
          var push = s_.push.step(dt), lift = s_.lift.step(dt), grow = s_.grow.step(dt), lv = s_.level.step(dt);
          ws(c, "transform", "translate3d(calc(var(--u) * " + (k * 316 + push).toFixed(2) + "), calc(var(--u) * " + (k * k * 12 * p + lift).toFixed(2) + "), 0) rotateZ(" + (k * 2 * p * (1 - lv)).toFixed(2) + "deg) rotateY(" + (k * -6 * p).toFixed(2) + "deg) scale(" + grow.toFixed(3) + ")"); ws(c, "z-index", on ? 20 : "");
        });
      });
    });
  });

  // ---- the card stack (Trust.tsx:169): cards stick, shrink .055 and tip 5deg a card
  safe(function () {
    all(".k-stack").forEach(function (st) {
      var cards = arr(st.children), n = cards.length, v = vis(st); if (n < 2 || n > 6) return;
      cards.forEach(function (c) { sty(c).transformOrigin = "50% 0"; });
      onTick(function () { if (!v.ok) return; var q = prog(st, 0, 0, 1, 1); cards.forEach(function (c, i) { var from = i / n, p = clamp((q - from) / (1 - from), 0, 1); ws(c, "transform", "perspective(1400px) rotateX(" + ((n - 1 - i) * 5 * p).toFixed(2) + "deg) scale(" + (1 - (n - 1 - i) * 0.055 * p).toFixed(4) + ")"); }); });
    });
  });

  // ---- the index (MoreThan.tsx): rule draws in 1.1s, name rises .95s; an accent card follows the pointer (spring 260/28/.6)
  safe(function () {
    all(".k-index").forEach(function (ix) {
      var rows = arr(qsaIn(ix, ".k-row")); cls(ix, 1, "k-js");
      rows.forEach(function (r, i) {
        var rule = mk(D, "i"), kids = arr(r.children), hold = [];
        rule.className = "k-rule"; add(r, rule);
        hold.push(animate(rule, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1100, easing: EA, delay: i * 80, fill: "both" }));
        kids.forEach(function (k, j) { hold.push(j === 0 ? animate(k, [{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 950, easing: EA, delay: 120 + i * 80, fill: "both" }) : animate(k, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 800, easing: EA, delay: 250 + i * 80, fill: "both" })); });
        hold.forEach(function (a) { a.pause(); });
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); hold.forEach(function (a) { a.play(); }); } }, { threshold: 0.3 }); io.observe(r);
      });
      if (!mm("(hover: hover) and (pointer: fine)") || !rows.length) return;
      var f = mk(D, "div"), sx = spring(260, 28, 0.6), sz = spring(260, 28, 0.6), seen = false, lastX = 0, v = vis(ix); f.className = "k-follow"; f.setAttribute("aria-hidden", "true"); add(ix, f);
      rows.forEach(function (r) { listen(r, "pointerenter", function () { var h = r.children[0]; f.textContent = ((h && gTC.call(h)) || "").slice(0, 40); cls(f, 1, "k-on"); }); });
      listen(ix, "pointerleave", function () { cls(f, -1, "k-on"); });
      // the card never sits over the button it points at (review 2026-12-03)
      listen(ix, "pointermove", function (e) { var b = rect(ix); if (near(e.target, ".k-btn")) cls(f, -1, "k-on"); else if (near(e.target, ".k-row")) cls(f, 1, "k-on"); sx.to = e.clientX - b.left; sz.to = e.clientY - b.top; if (!seen) { seen = true; sx.x = sx.to; sz.x = sz.to; } }, { passive: true });
      onTick(function (t, dt) { if (!v.ok || !seen) return; var x = sx.step(dt), y = sz.step(dt), lean = clamp((x - lastX) / M.max(dt, 0.001) * 0.012, -12, 12); lastX = x; sty(f).transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + lean.toFixed(2) + "deg)"; });
    });
  });

  // ---- the wordmark: letters rising .95s, .06s apart (Bits.tsx Wordmark)
  safe(function () {
    all(".k-wordmark").forEach(function (w) {
      var word = gTC.call(w) || ""; if (!word || word.length > 24) return; w.textContent = ""; var ls = [];
      Array.prototype.forEach.call(word, function (ch) { var m = mk(D, "span"), i = mk(D, "span"); cls(m, 1, "k-ch"); add(i, txt(D, ch)); add(m, i); add(w, m); ls.push(i); });
      var io = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; io.disconnect(); ls.forEach(function (l, i) { animate(l, [{ transform: "translateY(108%)" }, { transform: "none" }], { duration: 950, easing: EA, delay: i * 60, fill: "backwards" }); }); }, { threshold: 0.2 });
      io.observe(w);
    });
  });

  // ---- the mark facing the pointer (MarkFollow.tsx): eased .09, idle drift after 3s; a tile of stacked slices
  safe(function () {
    var m = mark; if (!m || !mm("(hover: hover) and (pointer: fine)")) return;
    var ph = cls(m, 0, "k-photo"), capX = ph ? 3 : calm ? 8 : 30, capY = ph ? 5 : calm ? 10 : 40, tx = ph ? 0 : -0.35, ty = ph ? 0 : 0.1, x = tx, y = ty, lastMove = 0, v = vis(m, 3); // a photograph only leans (review 2026-12-03: a tilted hero photo read as a bug)
    var slab = sty(m); slab.transformStyle = "preserve-3d"; if (ph) {
    for (var k = 1; k <= 18; k++) { var s = mk(D, "span"), ss = sty(s); ss.cssText = "position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:color-mix(in srgb, var(--k-room-2) " + (100 - k * 3) + "%, #000);transform:translateZ(" + (-k * 2) + "px)"; put(m, s, m.firstChild); }
    Array.prototype.forEach.call(m.children, function (c) { if (c.tagName !== "SPAN" || !sty(c).transform) { sty(c).position = "relative"; sty(c).transform = "translateZ(1px)"; } }); } // the logo stays in front of the slices (SCORE-1 #1); a logo floats with no slab (owner 2026-12-03)
    listen(W, "pointermove", function (e) { var r = rect(m); tx = clamp((e.clientX - (r.left + r.width / 2)) / (W.innerWidth * 0.45), -1, 1); ty = clamp((e.clientY - (r.top + r.height / 2)) / (W.innerHeight * 0.5), -1, 1); lastMove = NOW(); }, { passive: true });
    onTick(function (t) {
      if (!v.ok || !filmDone) return; var idle = t - lastMove > 3000, gx = idle ? M.sin(t / 1700) * 0.4 : tx, gy = idle ? M.cos(t / 2300) * 0.22 : ty;
      x += (gx - x) * (idle ? 0.03 : 0.09); y += (gy - y) * (idle ? 0.03 : 0.09); ws(m, "transform", "perspective(900px) rotateX(" + (-y * capX).toFixed(2) + "deg) rotateY(" + (x * capY).toFixed(2) + "deg)");
    });
  });

  // ---- the bar lights the section on screen (Nav.tsx); FAQ items slide in by side, .75s (Faq.tsx)
  safe(function () {
    var ls = all(".k-nav a").filter(function (a) { return !cls(a, 0, "k-btn") && /^#[\w-]+$/.test(attr(a, "href") || ""); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) ls.forEach(function (a) { var on = attr(a, "href") === "#" + e.target.id; if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current"); sty(a).color = on && near(a, ".k-menu") ? "var(--k-accent)" : ""; }); }); }, { rootMargin: "-45% 0px -50% 0px" });
    ls.forEach(function (a) { var t = gid(D, attr(a, "href").slice(1)); if (t) io.observe(t); });
    all(".k-faq").forEach(function (f, i) {
      var a = animate(f, [{ opacity: 0, transform: "translateX(calc(var(--u) * " + (i % 2 ? 40 : -40) + "))" }, { opacity: 1, transform: "none" }], { duration: 750, easing: EA, fill: "both" }); a.pause();
      var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); a.play(); } }, { threshold: 0.2 }); o.observe(f);
    });
  });

  // ---- buttons drawn toward the pointer (Bits.tsx Cta: spring 260/18/.4, .3/.4 of the offset)
  safe(function () {
    if (!mm("(hover: hover) and (pointer: fine)")) return;
    all(".k-btn").forEach(function (b) {
      var sx = spring(260, 18, 0.4), sz = spring(260, 18, 0.4), on = false, last = 0;
      listen(b, "pointermove", function (e) { var r = rect(b); sx.to = (e.clientX - r.left - r.width / 2) * 0.3; sz.to = (e.clientY - r.top - r.height / 2) * 0.4; on = true; last = NOW(); }, { passive: true });
      listen(b, "pointerleave", function () { sx.to = 0; sz.to = 0; last = NOW(); });
      onTick(function (t, dt) { if (!on && !sx.x && !sz.x) return; var x = sx.step(dt), y = sz.step(dt); if (!sx.to && !sz.to && M.abs(x) < 0.05 && M.abs(y) < 0.05 && t - last > 600) { on = false; sx.x = sz.x = sx.v = sz.v = 0; sty(b).translate = ""; return; } sty(b).translate = x.toFixed(2) + "px " + y.toFixed(2) + "px"; });
    });
  });

  // ---- the loader: only if not ready by 400 ms, gone by 1.2 s, wiped off upward
  safe(function () {
    var born = NOW(), el = null, gone = false;
    var exit = function () { if (gone) return; gone = true; if (!el) return; animate(el, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 600, easing: EB, fill: "forwards" }).onfinish = function () { del(el); }; };
    onTick(function (t) {
      var age = t - born;
      if (!el && !gone && age > 400 && D.readyState !== "complete") {
        el = mk(D, "div"); el.className = "k-loader"; el.setAttribute("aria-hidden", "true");
        var b = qs(D.body, ".k-nav-brand"), im = b && qs(b, "img"), nm = mk(D, "span");
        if (im) { var c = dup(im, true); add(el, c); } else { add(nm, txt(D, ((b && gTC.call(b)) || "").trim().slice(0, 40))); nm.className = "k-d3"; add(el, nm); }
        var line = mk(D, "i"); sty(line).background = cs.getPropertyValue("--k-accent"); sty(el).background = cs.getPropertyValue("--k-room"); sty(el).color = cs.getPropertyValue("--k-ground"); add(el, line); add(D.body, el);
      }
      if (!gone && (D.readyState === "complete" && age > 400 || age > 1200)) { if (el || age > 1200) exit(); else gone = true; }
    });
  });

  wake();
})();
