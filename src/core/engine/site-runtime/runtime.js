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
    // the bar steps aside while the page goes down and comes back going up, never with its menu open (landing Nav.tsx)
    var was = sy(); listen(W, "scroll", function () { var y = sy(), m = qs(nav, ".k-menu[open]"); cls(nav, !m && y > navH() * 3 && y > was + 2 ? 1 : y < was - 2 || y < navH() ? -1 : 0, "k-away"); was = y; }, { passive: true });
    listen(nav, "focusin", function () { cls(nav, -1, "k-away"); });
    arr(qsaIn(nav, ".k-nav-links a")).forEach(function (a, i) { if (!near(a, ".k-menu")) sty(a).setProperty("--n", i); });
  });

  // ---- colours, read as computed values and clamped
  var page = first(".k-page") || D.body, cs = W.getComputedStyle(page);
  var swatch = (function () { var c = mk(D, "canvas"); c.width = c.height = 1; return c.getContext("2d", { willReadFrequently: true }); })();
  var paint = function (v) { if (!v || !swatch) return null; swatch.fillStyle = "#010203"; swatch.fillStyle = v; swatch.clearRect(0, 0, 1, 1); swatch.fillRect(0, 0, 1, 1); return swatch.getImageData(0, 0, 1, 1).data; };
  var rgb = function (name, d) { var p = paint(cs.getPropertyValue(name).trim()); return p ? [p[0] / 255, p[1] / 255, p[2] / 255] : d; };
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

  // ---- the opening screen (client 2026-12-04): the brand rises on the room (React Bits SplitText, notice at its buttons), a line grows, a curtain lifts by 1.6 s; any input skips it
  safe(function () {
    var b = first(".k-nav-brand"), im = b && qs(b, "img"), name = ((b && gTC.call(b)) || (im && attr(im, "alt")) || "").trim().slice(0, 40), h = film || open || first(".k-hero");
    if (!im && !name) return;
    // the hero and the bar wait under the curtain and start as it lifts
    var held = (h ? h.getAnimations({ subtree: true }) : []).concat(nav ? nav.getAnimations({ subtree: true }) : []), el = mk(D, "div"), line = mk(D, "i"), pieces = [], gone = false;
    held.forEach(function (a) { a.pause(); });
    el.className = "k-loader"; el.setAttribute("aria-hidden", "true"); sty(el).background = cs.getPropertyValue("--k-room"); sty(el).color = cs.getPropertyValue("--k-ground"); sty(line).background = cs.getPropertyValue("--k-accent");
    if (im) { var c = dup(im, true); add(el, c); pieces.push(c); }
    if (name) { var w = mk(D, "span"); w.className = "k-d3"; name.split(/\s+/).forEach(function (wd, i) { var g = mk(D, "span"); if (i) add(w, txt(D, " ")); Array.prototype.forEach.call(wd, function (ch) { var s = mk(D, "span"); add(s, txt(D, ch)); add(g, s); pieces.push(s); }); add(w, g); }); add(el, w); } // whole words wrap, as SplitText's smartWrap
    add(el, line); add(D.body, el);
    // SplitText's rise (y 40, power3.out, 50 ms a letter), shortened so a long name lands by 1.05 s
    var gap = M.min(50, 300 / pieces.length);
    pieces.forEach(function (p, i) { animate(p, [{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.33,1,.68,1)", delay: 100 + i * gap, fill: "backwards" }); });
    animate(line, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 800, easing: EA, delay: 200, fill: "backwards" });
    var exit = function (now) {
      if (gone) return; gone = true; sty(el).pointerEvents = "none"; held.forEach(function (a) { safe(function () { a.play(); }); });
      if (now) return del(el);
      animate(el, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], { duration: 550, easing: EB, fill: "forwards" }).onfinish = function () { del(el); };
    };
    animate(el, [{ opacity: 1 }, { opacity: 1 }], { duration: 1050 }).onfinish = function () { exit(false); }; // the clock: no timers in the runtime
    var skip = function () { exit(true); };
    ["pointerdown", "keydown", "wheel", "touchmove"].forEach(function (n) { listen(W, n, skip, { passive: true }); });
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
    if (first(".k-mesh")) return; // a CSS mesh is the page's one moving ground (owner 2026-12-05)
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

  // ---- a figure's digits rolling into place, a k-odo or a fact's figure (landing Plans.tsx odometer); the words come back as text once it lands
  safe(function () {
    all(".k-odo, .k-facts dd").forEach(function (o) {
      var v = (gTC.call(o) || "").trim(); if (!v || o.children.length || v.length > (cls(o, 0, "k-odo") ? 12 : 40) || !/\d/.test(v)) return; o.textContent = ""; o.setAttribute("aria-label", v); var cols = [];
      Array.prototype.forEach.call(v, function (ch) {
        var c = mk(D, "span"); c.setAttribute("aria-hidden", "true"); add(o, c);
        if (!/\d/.test(ch)) { add(c, txt(D, ch)); return; }
        cls(c, 1, "k-dg"); var r = mk(D, "span"); for (var d = 0; d < 10; d++) { var b = mk(D, "span"); add(b, txt(D, "" + d)); add(r, b); } add(c, r); cols.push({ r: r, d: +ch });
      });
      var io = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; io.disconnect(); var left = cols.length; cols.forEach(function (k, i) { animate(k.r, [{ transform: "translateY(0)" }, { transform: "translateY(" + (-k.d * 10) + "%)" }], { duration: 1400 + i * 160, easing: EA, fill: "both" }).onfinish = function () { if (--left) return; o.textContent = v; o.removeAttribute("aria-label"); }; }); }, { rootMargin: "0px 0px -10% 0px" });
      io.observe(o);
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

  // ---- React Bits buttons (client 2026-12-04): the brand's press on its primary buttons, a second, different one on its ghosts (withPress)
  /* React Bits (StarBorder, GlareHover, Magnet, ClickSpark, SpecularButton, BorderGlow, SplitText), MIT + Commons Clause License Condition v1.0: Copyright (c) 2026 David Haz Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, and distribute the Software as part of an application, website, or product, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. Commons Clause Restriction: You may use this Software, including for any commercial purpose, so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */
  safe(function () {
    var RB = ["star", "glare", "magnet", "spark", "specular", "glow"], pick = function (k) { for (var i = 0; i < RB.length; i++) if (cls(page, 0, k + RB[i])) return RB[i]; return ""; };
    var P = pick("k-press-"), G = pick("k-ghost-"); if (!P && !G) return;
    var FX = {}, TAU = M.PI * 2, WH = [255, 255, 255], is = meth(Ep, "matches"), gcs = function (e) { return W.getComputedStyle(e); }, fine = mm("(hover: hover) and (pointer: fine)");
    var lum = function (p) { return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255; }, ink = function (e) { return paint(gcs(e).color) || WH; };
    var rgba = function (c, a) { return "rgba(" + M.round(c[0]) + "," + M.round(c[1]) + "," + M.round(c[2]) + "," + clamp(a, 0, 1).toFixed(3) + ")"; };
    var wrap = function (v, t) { return ((v % t) + t) % t; }, sstep = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    var rad = function (b) { return num(gcs(b).borderTopLeftRadius, 12); };
    var host = function (b) { if (gcs(b).position === "static") sty(b).position = "relative"; sty(b).isolation = "isolate"; };
    var layer = function (b, tag, css) { var e = mk(D, tag); e.setAttribute("aria-hidden", "true"); sty(e).cssText = "position:absolute;pointer-events:none;" + css; put(b, e, b.firstChild); return e; };
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { if (e.target._rb) e.target._rb(); }); wake(); });
    var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._on = e.isIntersecting; }); wake(); });

    // StarBorder: a light runs the border (4 s, trail .3, glow .6), laps on hover or focus, pulses from the press
    var outline = function (w, h, r0) {
      var r = M.max(0, M.min(r0, w / 2, h / 2)), arc = M.PI * r / 2, ac = M.max(0, w - 2 * r), dn = M.max(0, h - 2 * r);
      return { r: r, s: [[ac, r, 0, 1, 0, null], [arc, w - r, r, 0, 0, -M.PI / 2], [dn, w, r, 0, 1, null], [arc, w - r, h - r, 0, 0, 0], [ac, w - r, h, -1, 0, null], [arc, r, h - r, 0, 0, M.PI / 2], [dn, 0, h - r, 0, -1, null], [arc, r, r, 0, 0, M.PI]], total: M.max(1, 2 * ac + 2 * dn + 4 * arc) };
    };
    var pointAt = function (sh, d, p) {
      var s = wrap(d, sh.total);
      for (var i = 0; i < 8; i++) { var g = sh.s[i]; if (g[0] > 0 && s <= g[0]) { if (g[5] === null) { p.x = g[1] + g[3] * s; p.y = g[2] + g[4] * s; p.nx = g[4]; p.ny = -g[3]; } else { var a = g[5] + s / sh.r; p.nx = M.cos(a); p.ny = M.sin(a); p.x = g[1] + p.nx * sh.r; p.y = g[2] + p.ny * sh.r; } return p; } s -= g[0]; }
      return p;
    };
    var project = function (sh, px, py) {
      var best = Infinity, found = 0, off = 0;
      sh.s.forEach(function (g) {
        if (g[0] > 0) {
          var s, x, y; if (g[5] === null) { s = clamp((px - g[1]) * g[3] + (py - g[2]) * g[4], 0, g[0]); x = g[1] + g[3] * s; y = g[2] + g[4] * s; }
          else { var a = wrap(M.atan2(py - g[2], px - g[1]) - g[5], TAU); if (a > M.PI / 2) a = a > M.PI * 1.25 ? 0 : M.PI / 2; s = a * sh.r; x = g[1] + M.cos(g[5] + a) * sh.r; y = g[2] + M.sin(g[5] + a) * sh.r; }
          var dd = (px - x) * (px - x) + (py - y) * (py - y); if (dd < best) { best = dd; found = off + s; }
        }
        off += g[0];
      });
      return found;
    };
    var ease3 = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - M.pow(2 - 2 * t, 3) / 2; };
    FX.star = function (b) {
      var cv = layer(b, "canvas", "top:-48px;left:-48px;width:calc(100% + 96px);height:calc(100% + 96px);z-index:-1"), ctx = cv.getContext("2d"); if (!ctx) { del(cv); return false; }
      host(b); var head = ink(b), lite = lum(head) < 0.5, R = rad(b), v = vis(b, 5), pt = { x: 0, y: 0, nx: 0, ny: -1 }, pulses = [];
      var st = { w: 0, h: 0, dpr: 1, phase: 0, vel: 0, motion: 0, lap: -1, reveal: 0, flash: 0, hov: false, dirty: true };
      var shape = function () { return outline(M.max(1, st.w - 1), M.max(1, st.h - 1), R - 0.5); };
      var line = function (x1, y1, x2, y2, w, s) { ctx.lineWidth = w; ctx.strokeStyle = s; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      var trail = function (sh, hd, len, sign, k, tip) {
        if (len < 0.5 || k <= 0) return; var n = clamp(M.ceil(len / 2), 2, 90); pointAt(sh, hd, pt); var px = pt.x, py = pt.y;
        for (var i = 1; i <= n; i++) { pointAt(sh, hd - sign * len * (i / n), pt); var u = 1 - (i - 0.5) / n, f = u * u * k, c = lite ? head : mix(head, WH, M.pow(u, 6) * 0.65); ctx.lineCap = tip !== false && i === 1 ? "round" : "butt"; line(px, py, pt.x, pt.y, 2 + 6 * 0.6, rgba(c, f * (lite ? 0.1 : 0.2) * 0.6)); line(px, py, pt.x, pt.y, 1, rgba(c, f)); px = pt.x; py = pt.y; }
      };
      var bloom = function (x, y, k) {
        if (k <= 0) return; var reach = (12 + 40 * 0.6) * (lite ? 0.6 : 1), s = (lite ? 0.08 : 0.4) * 0.6 * k, g = ctx.createRadialGradient(x, y, 0, x, y, reach);
        g.addColorStop(0, rgba(head, s)); g.addColorStop(0.2, rgba(head, s * 0.4)); g.addColorStop(0.5, rgba(head, s * 0.1)); g.addColorStop(1, rgba(head, 0)); ctx.fillStyle = g; ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      };
      var draw = function (sh) {
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); if (st.w < 2 || st.h < 2) return;
        var o = 48.5 * st.dpr, tot = sh.total, sp = M.abs(st.motion), sign = st.motion >= 0 ? 1 : -1, k = st.reveal * (1 + 0.6 * st.flash), ring = st.flash * (lite ? 0.18 : 0.32);
        ctx.setTransform(st.dpr, 0, 0, st.dpr, o, o); ctx.globalCompositeOperation = lite ? "source-over" : "lighter"; ctx.lineCap = "butt";
        if (ring > 0.005 && ctx.roundRect) { ctx.lineWidth = 2.2; ctx.strokeStyle = rgba(head, ring); ctx.beginPath(); ctx.roundRect(0, 0, M.max(1, st.w - 1), M.max(1, st.h - 1), M.max(0, sh.r)); ctx.stroke(); }
        var still = clamp(1 - sp / M.max(1, tot / 4 * 0.6), 0, 1) * M.min(1, k), rest = (10 + 14 * 0.6 + 2) * still;
        trail(sh, st.phase, M.min(sp * 0.3 * 4, tot * 0.6), sign, M.min(1, k)); if (still > 0.01) { trail(sh, st.phase, rest, 1, still, false); trail(sh, st.phase, rest, -1, still, false); }
        pulses.forEach(function (p) { var f = M.pow(1 - p.age / 0.65, 2), tr = tot / 2 * (1 - M.pow(1 - M.min(1, p.age / 0.5), 2)), tl = M.min(tr, tot * 0.16); [1, -1].forEach(function (w) { var fr = p.o + w * tr; trail(sh, fr, tl, w, f); pointAt(sh, fr, pt); bloom(pt.x, pt.y, f * 0.8); }); });
        pointAt(sh, st.phase, pt); bloom(pt.x, pt.y, M.min(1.3, k));
      };
      onTick(function (t, dt) {
        if (!v.on || (!v.ok && !st.hov && st.lap < 0 && !pulses.length && st.flash < 0.01 && st.reveal > 0.998)) return; // off screen, or past the three moving pieces: the light rests where it is
        dt = clamp(dt, 0.001, 0.05);
        if (st.dirty) { st.dirty = false; st.w = b.offsetWidth; st.h = b.offsetHeight; st.dpr = M.min(W.devicePixelRatio || 1, 2); cv.width = M.max(1, M.round((st.w + 96) * st.dpr)); cv.height = M.max(1, M.round((st.h + 96) * st.dpr)); }
        var sh = shape(), tot = sh.total, extra = 0;
        st.reveal += (1 - st.reveal) * (1 - M.exp(-dt / 0.16)); st.flash *= M.exp(-dt / 0.22); st.vel += ((v.ok ? tot / 4 : 0) - st.vel) * (1 - M.exp(-dt / 0.45));
        if (st.lap >= 0) { var was = ease3(M.min(1, st.lap / 0.9)); st.lap += dt; extra = (ease3(M.min(1, st.lap / 0.9)) - was) * tot; if (st.lap >= 0.9) st.lap = -1; }
        st.motion = st.vel + extra / dt; st.phase = wrap(st.phase + st.vel * dt + extra, tot);
        for (var i = pulses.length - 1; i >= 0; i--) if ((pulses[i].age += dt) >= 0.65) pulses.splice(i, 1);
        draw(sh);
      });
      var local = function (e) { var r = rect(b); return [(e.clientX - r.left) * (r.width ? st.w / r.width : 1) - 0.5, (e.clientY - r.top) * (r.height ? st.h / r.height : 1) - 0.5]; };
      var pulse = function (o) { pulses.push({ o: o, age: 0 }); if (pulses.length > 4) pulses.shift(); st.flash = 1; wake(); };
      var lap = function () { if (st.lap < 0) st.lap = 0; wake(); };
      listen(b, "pointerenter", function () { st.hov = true; lap(); }); listen(b, "pointerleave", function () { st.hov = false; wake(); });
      listen(b, "pointerdown", function (e) { if (e.button !== 0 && e.pointerType === "mouse") return; var p = local(e); pulse(project(shape(), p[0], p[1])); });
      listen(b, "click", function (e) { if (e.detail === 0) pulse(st.phase); });
      listen(b, "focus", function () { if (is(b, ":focus-visible")) lap(); });
      b._rb = function () { st.dirty = true; }; ro.observe(b);
    };

    // GlareHover: a streak crosses in and back out (-45deg, size 30, softness .6, 650 ms, rim glint)
    var sm5 = function (t) { return t * t * t * (t * (t * 6 - 15) + 10); }, bump = function (t, c, h) { var d = M.abs(t - c); return d >= h ? 0 : sm5(1 - d / h); };
    FX.glare = function (b) {
      host(b); var tone = ink(b), fill = paint(gcs(b).backgroundColor), lt = lum(tone) > 0.5 || !!(fill && fill[3]), c = lt ? "#fff" : rgba(tone, 1), BAND = "position:absolute;top:50%;left:50%;will-change:transform;background:";
      var grad = function (o) { for (var s = [], i = 0; i <= 32; i++) { var t = i / 32, a = M.round(M.min(1, (bump(t, 0.5, 0.156) + 0.32 * bump(t, 0.5, 0.5)) * o) * 1000) / 10; s.push("color-mix(in srgb, " + c + " " + a + "%, transparent) " + (t * 100).toFixed(1) + "%"); } return "linear-gradient(90deg, " + s.join(", ") + ")"; };
      var gl = layer(b, "span", "inset:0;z-index:2;border-radius:inherit;overflow:hidden;mix-blend-mode:" + (lt ? "screen" : "normal")), band = mk(D, "span"), rim = mk(D, "span"), rb = mk(D, "span");
      sty(band).cssText = BAND + grad(0.5); sty(rb).cssText = BAND + grad(0.9);
      sty(rim).cssText = "position:absolute;inset:0;padding:1px;border-radius:inherit;-webkit-mask-image:linear-gradient(#000 0 0),linear-gradient(#000 0 0);-webkit-mask-clip:content-box,border-box;-webkit-mask-composite:xor;mask-image:linear-gradient(#000 0 0),linear-gradient(#000 0 0);mask-clip:content-box,border-box;mask-composite:exclude";
      add(gl, band); add(rim, rb); add(gl, rim);
      var ux = M.sin(-M.PI / 4), uy = -M.cos(-M.PI / 4), reach = 0, pos = -1e4, sw = null;
      var write = function () { var tf = "translate(-50%, -50%) rotate(-135deg) translateX(" + pos.toFixed(2) + "px)"; sty(band).transform = tf; sty(rb).transform = tf; };
      var measure = function () { var w = b.clientWidth, h = b.clientHeight, dg = M.hypot(w, h), bw = M.max(8, dg * 0.3); reach = (M.abs(w * ux) + M.abs(h * uy)) / 2 + bw / 2 + 2; [band, rb].forEach(function (e) { sty(e).width = bw + "px"; sty(e).height = dg + bw + "px"; }); if (!sw) pos = pos > 0 ? reach : -reach; write(); };
      var sweep = function (sign) { if (!reach) return; var end = sign * reach, from = sw || M.abs(pos) < reach ? pos : -end; if (from === end) return; sw = { from: from, to: end, at: NOW(), dur: M.max(120, 650 * M.abs(end - from) / (2 * reach)) }; wake(); };
      var along = function (e) { var r = rect(b); return (e.clientX - r.left - r.width / 2) * ux + (e.clientY - r.top - r.height / 2) * uy; };
      listen(b, "pointerenter", function (e) { sweep(along(e) > 0 ? -1 : 1); }); listen(b, "pointerleave", function (e) { sweep(along(e) > 0 ? 1 : -1); });
      listen(b, "focusin", function () { if (is(b, ":focus-visible")) sweep(1); });
      onTick(function (t) { if (!sw) return; var k = clamp((t - sw.at) / sw.dur, 0, 1); pos = sw.from + (sw.to - sw.from) * (1 - M.cos(M.PI * k)) / 2; write(); if (k >= 1) sw = null; });
      b._rb = measure; ro.observe(b); measure();
    };

    // Magnet: the nearest button within 100px follows the pointer (strength 2, spring 170/16/1), held to 14px
    var mags = [], mo = null, mp = null;
    var field = function (m) { var r = rect(m.b), dx = mp.x - (r.left - m.x + r.width / 2), dy = mp.y - (r.top - m.y + r.height / 2); return { dx: dx, dy: dy, out: M.hypot(M.max(0, M.abs(dx) - r.width / 2), M.max(0, M.abs(dy) - r.height / 2)) }; };
    var arb = function () { var win = null, best = Infinity, cb = Infinity; mags.forEach(function (m) { m.n = mp && m.b._on ? field(m) : null; if (!m.n || m.n.out > 100) return; var c = M.hypot(m.n.dx, m.n.dy); if (m.n.out < best || (m.n.out === best && c < cb)) { win = m; best = m.n.out; cb = c; } }); mo = win; wake(); };
    var magTick = function (t, dt) {
      dt = M.min(dt, 1 / 30) || 1 / 60;
      mags.forEach(function (m) {
        var tx = 0, ty = 0, n = m === mo && mp && m.n; if (n) { var p = 1 - sstep(50, 100, n.out), L; tx = n.dx / 2 * p; ty = n.dy / 2 * p; L = M.hypot(tx, ty); if (L > 14) { tx *= 14 / L; ty *= 14 / L; } }
        if (!m.x && !m.y && !m.vx && !m.vy && !tx && !ty) return;
        for (var i = 0, k = M.ceil(dt * 120), h = dt / k; i < k; i++) { m.vx += (170 * (tx - m.x) - 16 * m.vx) * h; m.x += m.vx * h; m.vy += (170 * (ty - m.y) - 16 * m.vy) * h; m.y += m.vy * h; }
        if (M.abs(tx - m.x) < 0.05 && M.abs(ty - m.y) < 0.05 && M.abs(m.vx) < 0.05 && M.abs(m.vy) < 0.05) { m.x = tx; m.y = ty; m.vx = m.vy = 0; }
        sty(m.b).translate = m.x || m.y ? m.x.toFixed(2) + "px " + m.y.toFixed(2) + "px" : "";
      });
    };
    FX.magnet = function (b) {
      if (!fine) return false; mags.push({ b: b, x: 0, y: 0, vx: 0, vy: 0, n: null }); seen.observe(b); if (mags.length > 1) return;
      var off = function () { mp = null; arb(); };
      listen(W, "pointermove", function (e) { if (e.pointerType === "touch") return; mp = { x: e.clientX, y: e.clientY }; arb(); }, { passive: true });
      listen(W, "scroll", function () { if (mp) arb(); }, { passive: true, capture: true }); listen(D.documentElement, "pointerleave", off); listen(W, "blur", off); onTick(magTick);
    };

    // ClickSpark: eight lines burst from the press (size 14, radius 30, width 2, 500ms ease-out, randomness .2)
    FX.spark = function (b) {
      host(b); var ly = layer(b, "span", "inset:0;z-index:1;overflow:visible"), col = rgba(ink(b), 1), bursts = [], lp = { t: -1e9, x: 0, y: 0 };
      var spawn = function (x, y) {
        var r = rect(b), sp = [], reach = 30 * 1.07 + 14 * 1.08 + 4 + 6, bx = { l: M.max(x - reach, 0), t: M.max(y - reach, 0), r: M.min(x + reach, W.innerWidth), b: M.min(y + reach, W.innerHeight) };
        for (var i = 0; i < 8; i++) sp.push({ a: -M.PI / 2 + TAU / 8 * (i + (M.random() - 0.5) * 0.18), reach: 1 + (M.random() - 0.5) * 0.14, sc: 1 + (M.random() - 0.5) * 0.16, life: 1 + (M.random() - 0.5) * 0.1 });
        if (bx.r - bx.l < 1 || bx.b - bx.t < 1) return;
        var ra = M.min(W.devicePixelRatio || 1, 2), c = mk(D, "canvas"), g = c.getContext("2d"); if (!g) return;
        c.width = M.ceil((bx.r - bx.l) * ra); c.height = M.ceil((bx.b - bx.t) * ra); c.setAttribute("aria-hidden", "true");
        sty(c).cssText = "position:absolute;display:block;pointer-events:none;left:" + (bx.l - r.left) + "px;top:" + (bx.t - r.top) + "px;width:" + (bx.r - bx.l) + "px;height:" + (bx.b - bx.t) + "px"; add(ly, c);
        bursts.push({ x: x, y: y, at: NOW(), sp: sp, c: c, g: g, ra: ra, l: bx.l, t: bx.t }); while (bursts.length > 32) del(bursts.shift().c); wake();
      };
      onTick(function (t) {
        if (!bursts.length) return;
        bursts.slice().forEach(function (q) {
          var el = M.max(0, t - q.at), g = q.g, alive = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, q.c.width, q.c.height); g.setTransform(q.ra, 0, 0, q.ra, -q.l * q.ra, -q.t * q.ra); g.strokeStyle = col; g.lineCap = "round";
          q.sp.forEach(function (s) { var p = el / (500 * s.life); if (p >= 1) return; alive = true; var d = 30 * s.reach * (1 - M.pow(1 - p, 3)), f = 1 - sstep(0.55, 1, p), L = d + M.max(0.01, 14 * s.sc * M.pow(1 - p, 1.6)), cx = M.cos(s.a), cy = M.sin(s.a); if (f <= 0) return; g.globalAlpha = f; g.lineWidth = 2 * s.sc; g.beginPath(); g.moveTo(q.x + cx * d, q.y + cy * d); g.lineTo(q.x + cx * L, q.y + cy * L); g.stroke(); });
          g.globalAlpha = 1; if (!alive) { del(q.c); bursts.splice(bursts.indexOf(q), 1); }
        });
      });
      listen(b, "pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button !== 0) return; lp = { t: NOW(), x: e.clientX, y: e.clientY }; spawn(e.clientX, e.clientY); });
      listen(b, "click", function (e) { if (e.pointerType === "mouse") return; if (e.detail === 0) { var r = rect(b); spawn(r.left + r.width / 2, r.top + r.height / 2); } else if (!(NOW() - lp.t < 700 && M.hypot(e.clientX - lp.x, e.clientY - lp.y) < 12)) spawn(e.clientX, e.clientY); });
    };

    // SpecularButton: a rim light turns to the pointer within 250px (idle .35, shine 10/34); one WebGL2 context for all
    var SV = "#version 300 es\nin vec2 aPosition;void main(){gl_Position=vec4(aPosition,0.,1.);}";
    var SF = "#version 300 es\nprecision highp float;uniform vec2 uCenter,uHalf,uEntry,uWindow;uniform float uRadius,uPx,uSpot,uIntensity,uThickness,uGlow;uniform vec3 uLineColor,uBaseColor;out vec4 outColor;" +
      "float roundedBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}" +
      "float loopPosition(vec2 p,vec2 b,float r){vec2 inner=b-r;float arc=1.5707963*r;float quarter=inner.x+inner.y+arc;vec2 a=abs(p);vec2 q=a-inner;float s=q.x>0.&&q.y>0.?inner.y+atan(q.y,q.x)*r:(q.x>q.y?min(a.y,inner.y):inner.y+arc+inner.x-min(a.x,inner.x));if(p.x<0.)s=p.y>=0.?2.*quarter-s:2.*quarter+s;else if(p.y<0.)s=4.*quarter-s;return s/max(4.*quarter,.0001);}" +
      "float lobe(float position,float center){float gap=abs(fract(position-center+.5)-.5);return 1.-smoothstep(uWindow.x,uWindow.x+uWindow.y,gap);}" +
      "void main(){vec2 p=gl_FragCoord.xy-uCenter;float d=roundedBox(p,uHalf,uRadius);float position=loopPosition(p,uHalf,uRadius);float key=lobe(position,uSpot);float back=lobe(position,uSpot+.5);float streak=key+back*.45;float width=max(uThickness*uPx*mix(1.,max(key,back),.6),.35);" +
      "float band=smoothstep(-width-.6,-width+.6,d)*(1.-smoothstep(-.6,.6,d));float hair=smoothstep(-uPx-.6,-uPx+.6,d)*(1.-smoothstep(-.6,.6,d));float inside=1.-smoothstep(-.6,.6,d);vec2 pool=(p-uEntry)/(uHalf.y*vec2(1.6,1.1));" +
      "float glow=streak*.2*exp(-abs(d+width*.5)/(5.*uPx))+inside*.08*exp(-dot(pool,pool));float light=clamp((band*streak+glow*uGlow)*uIntensity,0.,1.);vec4 base=vec4(uBaseColor,1.)*hair*.6;outColor=vec4(uLineColor,1.)*light+base*(1.-light);}";
    var w1 = function (v) { return v - M.floor(v); };
    var loopPos = function (x, y, hx, hy, r) { var ix = hx - r, iy = hy - r, arc = M.PI / 2 * r, q = ix + iy + arc, ax = M.abs(x), ay = M.abs(y), qx = ax - ix, qy = ay - iy, s; if (qx > 0 && qy > 0) s = iy + M.atan2(qy, qx) * r; else if (qx > qy) s = M.min(ay, iy); else s = iy + arc + ix - M.min(ax, ix); if (x < 0) s = y >= 0 ? 2 * q - s : 2 * q + s; else if (y < 0) s = 4 * q - s; return w1(s / M.max(4 * q, 0.0001)); };
    var rimPoint = function (pos, hx, hy, r) {
      var ix = hx - r, iy = hy - r, arc = M.PI / 2 * r, q = ix + iy + arc, s = w1(pos) * 4 * q, sx = 1, sy = 1, x, y;
      if (s > 3 * q) { s = 4 * q - s; sy = -1; } else if (s > 2 * q) { s -= 2 * q; sx = sy = -1; } else if (s > q) { s = 2 * q - s; sx = -1; }
      x = ix - (s - iy - arc); y = hy; if (s <= iy) { x = hx; y = s; } else if (s <= iy + arc) { var a = (s - iy) / M.max(r, 0.0001); x = ix + M.cos(a) * r; y = iy + M.sin(a) * r; }
      return [x * sx, y * sy];
    };
    var spec = null, specs = [], sp = { x: 0, y: 0, k: false };
    var specGL = function () {
      var c = mk(D, "canvas"), gl = c.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!gl) return false;
      var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; };
      var vs = sh(gl.VERTEX_SHADER, SV), fs = sh(gl.FRAGMENT_SHADER, SF), pr = gl.createProgram(); if (!vs || !fs) return false;
      gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, "aPosition"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      var U = {}, vao = gl.createVertexArray(); "uCenter uHalf uRadius uPx uSpot uEntry uLineColor uBaseColor uIntensity uWindow uThickness uGlow".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      var g = { c: c, gl: gl, pr: pr, U: U, dead: false }; listen(c, "webglcontextlost", function () { g.dead = true; specs.forEach(function (s) { del(s.cv); }); }); return g;
    };
    var poke = function () { specs.forEach(function (s) { if (s.b._on) { s.r = rect(s.b); s.live = true; } }); wake(); };
    FX.specular = function (b) {
      if (spec === null) { spec = specGL(); if (spec) { listen(W, "pointermove", function (e) { sp.x = e.clientX; sp.y = e.clientY; sp.k = true; poke(); }, { passive: true }); var end = function (e) { if (e.pointerType === "mouse") return; sp.k = false; poke(); }; listen(W, "pointerup", end, { passive: true }); listen(W, "pointercancel", end, { passive: true }); listen(D.documentElement, "pointerleave", function () { sp.k = false; poke(); }); } }
      if (!spec) return false;
      host(b); var cv = layer(b, "canvas", "top:-24px;left:-24px;width:calc(100% + 48px);height:calc(100% + 48px);z-index:-1;display:block"), c2 = cv.getContext("2d"); if (!c2) { del(cv); return false; }
      var tone = ink(b), bg = paint(gcs(b).backgroundColor), lc = [tone[0] / 255, tone[1] / 255, tone[2] / 255], bc = mix(lc, bg && bg[3] ? [bg[0] / 255, bg[1] / 255, bg[2] / 255] : rgb("--k-ground", [1, 1, 1]), 0.7);
      var s = { b: b, cv: cv, w: 1, h: 1, ra: 1, R: rad(b), spot: 0, level: 0.35, press: 0, ready: false, live: true, dirty: true, r: null }; specs.push(s);
      var cr = function () { return M.min(s.R, s.w / 2, s.h / 2); };
      var restSpot = function () { var r = cr(), ins = r * (1 - M.SQRT1_2); return loopPos(ins - s.w / 2, s.h / 2 - ins, s.w / 2, s.h / 2, r); };
      var aim = function () {
        if (!sp.k || !s.r) return null; var r = s.r, sc = r.width / s.w || 1, hx = s.w / 2, hy = s.h / 2, x = (sp.x - r.left - r.width / 2) / sc, y = (r.top + r.height / 2 - sp.y) / sc;
        var d = M.hypot(M.max(M.abs(x) - hx, 0), M.max(M.abs(y) - hy, 0)), t = clamp(1 - d / 250, 0, 1), nr = t * t * (3 - 2 * t), at = loopPos(x, y, hx, hy, cr()); if (d > 0) return { spot: at, near: nr };
        var dp = clamp(M.min(hx - M.abs(x), hy - M.abs(y)) / (hy * 0.8), 0, 1), sw = restSpot() - x / hx * 0.06 - y / hy * 0.02, of = sw - at - M.round(sw - at); return { spot: w1(at + of * dp * dp * (3 - 2 * dp)), near: nr };
      };
      var draw = function () {
        var gl = spec.gl, U = spec.U, cw = cv.width, ch = cv.height, kx = cw / (s.w + 48), ky = ch / (s.h + 48), r = cr(), rp = rimPoint(s.spot, s.w / 2, s.h / 2, r), len = M.max(M.hypot(rp[0], rp[1]), 0.0001), pull = 1 - M.min(0.35 * s.h / 2, len) / len;
        if (spec.c.width < cw) spec.c.width = cw; if (spec.c.height < ch) spec.c.height = ch;
        gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(spec.pr);
        gl.uniform2f(U.uCenter, (24 + s.w / 2) * kx, (24 + s.h / 2) * ky); gl.uniform2f(U.uHalf, s.w / 2 * kx, s.h / 2 * ky); gl.uniform1f(U.uRadius, r * kx); gl.uniform1f(U.uPx, s.ra); gl.uniform1f(U.uSpot, s.spot);
        gl.uniform2f(U.uEntry, rp[0] * pull * kx, rp[1] * pull * ky); gl.uniform3fv(U.uLineColor, lc); gl.uniform3fv(U.uBaseColor, bc); gl.uniform1f(U.uIntensity, s.level + s.press * 0.8);
        gl.uniform2f(U.uWindow, 10 / 360 + s.press * 0.06, 34 / 360 + 0.0001); gl.uniform1f(U.uThickness, 1.2); gl.uniform1f(U.uGlow, 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
        c2.clearRect(0, 0, cw, ch); c2.drawImage(spec.c, 0, spec.c.height - ch, cw, ch, 0, 0, cw, ch);
      };
      onTick(function (t, dt) {
        if (spec.dead || !s.live || !b._on) return; dt = M.min(0.05, dt) || 1 / 60;
        if (s.dirty) { s.dirty = false; s.w = M.max(1, b.offsetWidth); s.h = M.max(1, b.offsetHeight); s.ra = M.min(W.devicePixelRatio || 1, 3); cv.width = M.max(1, M.round((s.w + 48) * s.ra)); cv.height = M.max(1, M.round((s.h + 48) * s.ra)); }
        var tg = aim(), lv = 0.35 + 0.65 * (tg ? tg.near : 0), diff; if (!s.ready) { s.spot = restSpot(); s.ready = true; }
        diff = (tg && tg.near > 0 ? tg.spot : restSpot()) - s.spot; diff -= M.round(diff); s.spot = w1(s.spot + diff * (1 - M.exp(-dt * 8)));
        s.level += (lv - s.level) * (1 - M.exp(-dt * 7)); s.press *= M.exp(-dt * 5); draw();
        if (M.abs(diff) <= 0.0002 && M.abs(lv - s.level) <= 0.001 && s.press <= 0.002) s.live = false;
      });
      listen(b, "pointerdown", function (e) { sp.x = e.clientX; sp.y = e.clientY; sp.k = true; s.press = 1; poke(); });
      b._rb = function () { s.dirty = s.live = true; }; ro.observe(b); seen.observe(b);
    };

    // BorderGlow: the edge nearest the pointer lights in the brand's colours (sensitivity 30, cone 25, radius 40); its look is the kit's .k-bglow
    FX.glow = function (b) {
      host(b); var e = layer(b, "span", ""), bg = paint(gcs(b).backgroundColor), around = ink(b.parentElement || page), surf = bg && bg[3] ? bg : lum(around) < 0.5 ? WH : [0, 0, 0];
      e.className = "k-bglow-e"; cls(b, 1, "k-bglow"); if (lum(surf) > 0.706) cls(b, 1, "k-bglow-light"); sty(b).setProperty("--k-card", bg && bg[3] ? rgba(bg, bg[3] / 255) : "transparent");
      listen(b, "pointermove", function (ev) {
        var r = rect(b), cx = r.width / 2, cy = r.height / 2, dx = ev.clientX - r.left - cx, dy = ev.clientY - r.top - cy, kx = dx ? cx / M.abs(dx) : Infinity, ky = dy ? cy / M.abs(dy) : Infinity, a = dx || dy ? M.atan2(dy, dx) * 180 / M.PI + 90 : 0;
        ws(b, "--k-edge", (clamp(1 / M.min(kx, ky), 0, 1) * 100).toFixed(3)); ws(b, "--k-angle", (a < 0 ? a + 360 : a).toFixed(3) + "deg");
      }, { passive: true });
    };

    all(".k-btn").forEach(function (b) { var e = cls(b, 0, "k-ghost") ? G : P; if (e) safe(function () { if (FX[e](b) !== false) cls(b, 1, "k-rb"); }); });
  });

  safe(function () { all(".k-rail>ol").forEach(function (o) { o.setAttribute("tabindex", "0"); }); }); // a swipe row a keyboard can scroll (review 2026-12-05)

  // ---- spotlight cards: the light follows the pointer across the set (owner 2026-12-05)
  safe(function () {
    if (!mm("(hover: hover) and (pointer: fine)")) return;
    all(".k-spot").forEach(function (set) {
      var kids = arr(set.children);
      var px, py, pon, q = 0;
      listen(set, "pointermove", function (e) { px = e.clientX; py = e.clientY; pon = near(e.target, ".k-spot>*"); if (q) return; q = 1; W.requestAnimationFrame(function () { q = 0; var rs = kids.map(function (c) { return rect(c); }); kids.forEach(function (c, i) { ws(c, "--k-x", (px - rs[i].left | 0) + "px"); ws(c, "--k-y", (py - rs[i].top | 0) + "px"); cls(c, c === pon ? 1 : -1, "k-on"); }); }); }, { passive: true });
      listen(set, "pointerleave", function () { kids.forEach(function (c) { cls(c, -1, "k-on"); }); });
    });
  });

  // ---- buttons drawn toward the pointer (Bits.tsx Cta: spring 260/18/.4, .3/.4 of the offset)
  safe(function () {
    if (!mm("(hover: hover) and (pointer: fine)")) return;
    all(".k-btn").forEach(function (b) {
      if (cls(b, 0, "k-rb")) return; // a React Bits press moves it its own way
      var sx = spring(260, 18, 0.4), sz = spring(260, 18, 0.4), on = false, last = 0;
      listen(b, "pointermove", function (e) { var r = rect(b); sx.to = (e.clientX - r.left - r.width / 2) * 0.3; sz.to = (e.clientY - r.top - r.height / 2) * 0.4; on = true; last = NOW(); }, { passive: true });
      listen(b, "pointerleave", function () { sx.to = 0; sz.to = 0; last = NOW(); });
      onTick(function (t, dt) { if (!on && !sx.x && !sz.x) return; var x = sx.step(dt), y = sz.step(dt); if (!sx.to && !sz.to && M.abs(x) < 0.05 && M.abs(y) < 0.05 && t - last > 600) { on = false; sx.x = sz.x = sx.v = sz.v = 0; sty(b).translate = ""; return; } sty(b).translate = x.toFixed(2) + "px " + y.toFixed(2) + "px"; });
    });
  });


  wake();
})();
