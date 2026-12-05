// Site craft (owner 2026-12-02: the Studio's websites made like the front door, not AI-made): the prompt's craft rules, a trusted CSS kit of the
// front door's motion and depth that the page links by class, and the guide the code workspace reads. design/09-ai.md "Site craft v1".
import { readFileSync } from "node:fs";
import { join } from "node:path";

const E = "cubic-bezier(.16,1,.3,1)", EB = "cubic-bezier(.76,0,.24,1)";
const u = (n: number) => `calc(var(--u)*${n})`;
const RM = "@media (prefers-reduced-motion:no-preference)";
const VIEW = "@supports (animation-timeline:view())";
const FIT = `min(max(.8px,calc(100cqi/1440)),calc((100svh - 96px)/760))`;
const WEIGHT = "var(--k-display-weight,800)", TRACK = "var(--k-track,-.045em)";

/** The kit: `.k-*` selectors only, no "<", backslash, url() or comment; it is added after the page is made safe, so it is never run through cleanCss. */
export const SITE_KIT = [
  `.k-page{container-type:inline-size;overflow-x:clip;--u:max(.8px,calc(100cqi/1440));--g:${u(72)};--gap:${u(104)};--k-nav-h:max(60px,${u(68)});background:var(--k-ground,#fff);color:var(--k-ink,#111);font-family:var(--k-body,system-ui,sans-serif);font-size:max(16px,${u(17)});line-height:1.55}`,
  `@media (max-width:1023px){.k-page{--u:calc(100cqi/1024)}}`,
  `.k-page :where(a:not(.k-btn)){color:inherit;text-decoration-thickness:1px;text-underline-offset:.2em}`,
  `.k-page :where(.k-d1,.k-d2,.k-d3)+:where(p,.k-lead){margin-top:max(.5em,${u(20)})}`, // tight display lines never touch the line under them (review 2026-12-03)
  `@media (max-width:767px){.k-page{--u:calc(100cqi/390);--g:${u(20)};--gap:${u(56)}}}`,
  `.k-flow{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap);padding:calc(var(--gap)*.6) var(--g)}`,
  `.k-near{margin-top:${u(-48)}}.k-far{margin-top:${u(48)}}`,
  `@media (max-width:767px){.k-near{margin-top:${u(-24)}}.k-far{margin-top:${u(24)}}}`,
  `.k-d1,.k-d2,.k-d3{margin:0;font-family:var(--k-display,inherit);font-weight:${WEIGHT};letter-spacing:${TRACK};line-height:.95;text-wrap:balance;overflow-wrap:break-word}`,
  `.k-d1{font-size:${u(120)}}.k-d2{font-size:${u(84)}}.k-d3{font-size:${u(52)};letter-spacing:calc(${TRACK}*.85);line-height:1}`,
  `.k-film .k-d1,.k-open .k-d1{font-size:${u(104)}}`,
  `@media (max-width:767px){.k-d1,.k-film .k-d1,.k-open .k-d1{font-size:${u(50)}}.k-d2{font-size:${u(38)}}.k-d3{font-size:${u(30)}}}`,
  `.k-lead{max-width:60ch;margin:0;font-size:max(16px,${u(21)});line-height:1.5}`,
  `.k-muted{color:var(--k-muted,inherit)}`,
  // owner 2026-12-03 (car site: "no spacing, nothing"): headings and leads had margin 0, so a block ran into the next; a grid or film row keeps its own gap
  `.k-eyebrow{margin-block-end:${u(20)}}.k-d1+*,.k-d2+*,.k-d3+*{margin-block-start:${u(28)}}.k-lead+*{margin-block-start:${u(32)}}`,
  `.k-grid>*,.k-film>*,.k-open>*,.k-open>:nth-child(2)>*{margin-block-start:0}`,
  // a fill statement is capped (owner 2026-12-03: four lines filled the viewport): about three lines at 1440, a short measure
  `.k-fill{max-width:22ch;line-height:1.05}.k-fill.k-d1,.k-fill.k-d2{font-size:${u(64)}}`,
  `@media (max-width:767px){.k-fill.k-d1,.k-fill.k-d2{font-size:${u(34)}}}`,
  `.k-eyebrow{display:inline-flex;align-items:center;font-size:max(13px,${u(14.5)});font-weight:600}`,
  `.k-eyebrow::before{content:"";flex:none;width:var(--k-mark-w,.62em);height:var(--k-mark-h,.62em);margin-right:var(--k-mark-gap,.6em);border-radius:var(--k-mark-r,.18em);background:var(--k-accent)}.k-plane .k-eyebrow::before{background:currentColor}.k-plane .k-btn:not(.k-ghost){background:var(--k-ground);color:var(--k-ink);border-color:var(--k-ground)}`,
  `.k-surface{padding:${u(32)};border-radius:var(--k-radius-card,${u(24)});background:var(--k-surface);box-shadow:0 0 0 1px var(--k-line),0 ${u(34)} ${u(70)} ${u(-44)} color-mix(in srgb,var(--k-room) 45%,transparent)}`,
  // a photograph slot: its proportions are kept, a photo that could not be made shows its label on a tint
  `.k-shot{margin:0;aspect-ratio:var(--k-ar,3/2);overflow:clip;border-radius:var(--k-radius-card,${u(24)});background:var(--k-tint,var(--k-surface));color:var(--k-muted,inherit)}`,
  `.k-shot>img{display:block;width:100%;height:100%;object-fit:cover}`,
  `.k-ph{box-sizing:border-box;display:grid;width:100%;height:100%;place-items:end start;padding:${u(20)};font-size:max(13px,${u(14.5)});color:inherit}`,
  // owner 2026-12-03: a product's colours switch with CSS alone; the checked chip's photo cross-fades in
  `.k-colours{display:grid;grid-template-columns:repeat(4,max-content) minmax(0,1fr);gap:${u(12)};align-items:center}.k-colours>input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}`,
  `.k-colours>.k-colour-shot{grid-area:1/1/2/-1;opacity:0;visibility:hidden}.k-colours>label{grid-row:2;display:inline-flex;align-items:center;gap:${u(10)};min-height:44px;box-sizing:border-box;padding:6px 16px 6px 6px;border-radius:var(--k-radius,999px);box-shadow:0 0 0 1px var(--k-line);cursor:pointer;font-size:max(14px,${u(15)})}`,
  `.k-colours>label::before{content:"";width:30px;height:30px;border-radius:50%;background:var(--c,var(--k-tint));box-shadow:inset 0 0 0 1px color-mix(in srgb,currentColor 22%,transparent)}.k-colours>input:checked+label{box-shadow:0 0 0 2px var(--k-ink)}.k-colours>input:focus-visible+label{outline:2px solid var(--k-accent);outline-offset:3px}`,
  [1, 2, 3, 4].map((n) => `.k-colours>input:nth-of-type(${n}):checked~.k-colour-shot:nth-of-type(${n})`).join(",") + "{opacity:1;visibility:visible}",
  `${RM}{.k-colours>.k-colour-shot{transition:opacity .5s cubic-bezier(.2,.7,.2,1),visibility .5s}}`,
  // layout: twelve columns, four on a phone; a child takes its columns from --k-col
  `.k-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${u(24)};row-gap:${u(32)}}`,
  `.k-grid>*{grid-column:var(--k-col,1/-1);min-width:0}`,
  `@media (max-width:767px){.k-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.k-grid>*{grid-column:1/-1}}`,
  `.k-grid.k-cards{grid-template-columns:repeat(12,minmax(0,1fr))}@media (max-width:767px){.k-grid.k-cards{grid-template-columns:repeat(4,minmax(0,1fr))}}`, // a grid of cards keeps the twelve columns its --k-col spans name (owner 2026-12-03: cards one letter wide)
  `.k-grid>.k-block3,.k-grid>.k-solids{grid-row:1/span 4;align-self:center;justify-self:center}`,
  // the room's four solids: one grid area, shades by position, the second column dropped so they sit at four depths
  `.k-solids{display:grid;grid-template-columns:repeat(2,auto);gap:${u(36)} ${u(48)};justify-items:center;padding-bottom:${u(48)}}`,
  `.k-solids>.k-block3{--s:${u(88)}}.k-solids>:nth-child(even){translate:0 ${u(48)}}`,
  `.k-solids>:nth-child(1){--d:6s}.k-solids>:nth-child(2){--d:7s;--c:color-mix(in srgb,var(--k-accent) 55%,var(--k-ground))}.k-solids>:nth-child(3){--d:8s;--c:var(--k-ground)}.k-solids>:nth-child(4){--d:9s;--c:var(--k-room-2)}`,
  `@media (max-width:767px){.k-grid>.k-block3,.k-grid>.k-solids{grid-row:auto;justify-self:center}}`,
  `.k-row{padding-block:${u(28)};border-top:1px solid var(--k-line)}.k-row>.k-btn{justify-self:end;white-space:nowrap}`,
  `.k-sticky{position:sticky;top:calc(var(--k-nav-h) + ${u(24)});align-self:start}`,
  `.k-page [id]{scroll-margin-top:calc(var(--k-nav-h) + ${u(16)})}`,
  `@media (max-width:767px){.k-sticky{position:static}}`,
  `.k-dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:${u(12)} ${u(40)};margin:${u(28)} 0}.k-dl dt{color:var(--k-muted,inherit)}.k-dl dd{margin:0;overflow-wrap:anywhere}@media (max-width:767px){.k-dl{grid-template-columns:minmax(0,1fr);row-gap:${u(4)}}.k-dl dd+dt{margin-top:${u(14)}}}`,
  `.k-page :where(p,.k-lead,.k-dl)+.k-shot{margin-top:${u(40)}}`,
  // planes: a dark room, the solid accent, a soft tint; children of the page, between the flows
  `.k-room,.k-plane,.k-tint{position:relative;padding:var(--gap) var(--g)}`,
  `.k-room{background:var(--k-room);color:var(--k-ground)}`,
  // axe 2026-12-02, ferrow: --k-muted is set for the light ground, so dark grounds get their own, 4.5:1 or more on the room
  `.k-room,.k-film,.k-pin-panel,.k-dark .k-flow{--k-muted:color-mix(in srgb,var(--k-ground) 72%,var(--k-room))}.k-plane{--k-muted:var(--k-on-accent)}`,
  `.k-page.k-dark{background:var(--k-room)}.k-dark .k-flow{background:var(--k-room);color:var(--k-ground);--k-ink:var(--k-ground);--k-surface:var(--k-room-2);--k-tint:var(--k-room-2);--k-line:color-mix(in srgb,var(--k-ground) 16%,transparent)}`,
  `.k-plane{background:var(--k-accent);color:var(--k-on-accent)}`,
  `.k-tint{background:var(--k-tint,var(--k-surface))}`,
  // owner 2026-12-03 ("screens look cut out"): planes are rounded cards, never a hard edge or a grey fade; they stay rounded once the scroll clip has opened
  `.k-room,.k-plane,.k-tint,.k-film{border-radius:var(--k-radius-card,${u(40)})}`,
  `.k-room:has(+.k-foot),.k-flow:has(+.k-foot)>.k-room:last-child{border-bottom-left-radius:0!important;border-bottom-right-radius:0!important}.k-room+.k-foot,.k-flow:has(>.k-room:last-child)+.k-foot{border-top-left-radius:0!important;border-top-right-radius:0!important}.k-room:has(>.k-ground){overflow:clip}`, // a room meets the footer as one block (owner 2026-12-03: Petal Post's seam)
  `.k-nav+.k-film{border-start-start-radius:0;border-start-end-radius:0}`, // the first screen meets the bar square, never with cream corners under it (review 2026-12-03)
  `.k-room>*+*,.k-plane>*+*,.k-tint>*+*{margin-top:calc(var(--gap)*.5)}`,
  // the bar
  `.k-nav{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:${u(32)};height:var(--k-nav-h);padding-inline:var(--g);background:var(--k-room);color:var(--k-ground)}`,
  `.k-nav.k-light{background:var(--k-ground)!important;color:var(--k-ink)!important;box-shadow:0 1px 0 var(--k-line)}.k-nav.k-light::before,.k-nav.k-light::after{content:none!important}.k-nav.k-light .k-nav-links a,.k-nav.k-light .k-nav-brand,.k-nav.k-light .k-menu summary{color:var(--k-ink)!important}`, // the light bar holds whatever layer or colour the page drew on it (QA 2026-12-03: dark words on a dark overlay)
  `.k-nav a{text-decoration:none;font-size:max(14px,${u(15)});font-weight:600}.k-nav a:not(.k-btn){color:inherit}`,
  `.k-nav-brand{display:inline-flex;align-items:center;gap:${u(12)};min-height:44px;margin-right:auto}.k-nav-brand img{display:block;height:max(40px,${u(60)});width:auto;max-width:min(${u(260)},48vw)}`,
  `.k-nav-brand img.k-brand-row{height:max(44px,${u(64)})!important;width:auto!important;max-width:min(${u(340)},62vw)!important}`, // a whole logo in the bar reads at its size, whatever the page's own CSS says (owner 2026-12-03)
  `.k-nav-brand>span{font-family:var(--k-display,inherit);font-weight:var(--k-display-weight,600);letter-spacing:var(--k-track,0);font-size:max(17px,${u(21)});line-height:1;white-space:nowrap}.k-nav-brand:has(>span) img{height:max(30px,${u(38)})}`,
  `.k-nav.k-light .k-nav-brand img{filter:invert(1) hue-rotate(180deg)}`, // the logo is drawn for dark grounds, turned for a light bar (owner 2026-12-03)
  `.k-nav-brand img.k-brand-light{display:none}.k-nav.k-light .k-nav-brand img:has(+img.k-brand-light){display:none}.k-nav.k-light .k-nav-brand img.k-brand-light{display:block;filter:none}`, // a logo with its own colours shows them on a light bar
  `.k-nav-links{display:flex;gap:${u(32)}}.k-nav-links a{display:inline-flex;align-items:center;min-height:44px}`,
  `.k-nav .k-btn{min-height:44px;padding-inline:max(18px,${u(22)})}@media (max-width:767px){.k-nav .k-btn{min-height:40px;padding-inline:14px;font-size:13px}.k-page p,.k-page dd,.k-page li,.k-page a{overflow-wrap:break-word}}@media (max-width:479px){.k-nav>.k-btn{display:none}}`,
  `.k-menu{display:none}`,
  `@media (max-width:767px){.k-nav>.k-nav-links{display:none}.k-menu{display:block}}`,
  `.k-menu summary{display:flex;align-items:center;gap:.6em;min-height:44px;font-size:max(14px,${u(15)});font-weight:600;list-style:none;cursor:pointer}`,
  `.k-menu summary::-webkit-details-marker{display:none}`,
  `.k-menu summary::after{content:"";flex:none;width:14px;aspect-ratio:1;background:linear-gradient(currentColor 0 0) center/100% 2px no-repeat,linear-gradient(currentColor 0 0) center/2px 100% no-repeat}`,
  `.k-menu[open] summary::after{transform:rotate(45deg)}`,
  `.k-menu .k-nav-links{position:absolute;inset-inline:0;top:var(--k-nav-h);height:calc(100svh - var(--k-nav-h));overflow:auto;align-content:start;display:grid;gap:0;padding:${u(8)} var(--g) ${u(24)};background:var(--k-room);box-shadow:0 ${u(24)} ${u(40)} ${u(-24)} color-mix(in srgb,var(--k-room) 60%,transparent)}`,
  `.k-nav.k-light .k-menu .k-nav-links{background:var(--k-ground)}`,
  `.k-menu .k-nav-links a{border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}`,
  // the first screens: a dark room with the logo on a slab, or a light page with the headline across eight columns
  `.k-film,.k-open{--u:${FIT};box-sizing:border-box;min-height:calc(100svh - var(--k-nav-h));padding:${u(56)} var(--g)}`,
  `@media (max-width:1023px){.k-film,.k-open{--u:min(calc(100cqi/1024),calc((100svh - 96px)/760))}}`,
  `@media (max-width:767px){.k-film,.k-open{--u:min(calc(100cqi/390),calc((100svh - 96px)/640))}}`,
  `.k-film{position:relative;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);column-gap:var(--g);row-gap:${u(28)};align-content:center;justify-items:start;text-align:start;background:var(--k-room);color:var(--k-ground);perspective:${u(1600)};overflow:clip}`,
  `.k-film>*{min-width:0}`,
  `.k-film-mark{grid-column:2;grid-row:1/span 3;justify-self:end;align-self:center;display:grid;place-items:center;width:min(${u(380)},46svh);aspect-ratio:1;border-radius:var(--k-radius-card,${u(24)});background:var(--k-room-2);transform-style:preserve-3d}`,
  `.k-film-mark:not(.k-photo){border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--k-accent) 34%,transparent),color-mix(in srgb,var(--k-accent) 10%,transparent) 55%,transparent)}`, // no tile: the logo floats in its own light (owner 2026-12-03)
  `.k-film-mark:not(.k-photo) img{display:block;width:80%;height:80%;object-fit:contain;position:relative;z-index:1;filter:drop-shadow(0 0 ${u(28)} color-mix(in srgb,var(--k-accent) 40%,transparent))}`,
  `.k-film-mark.k-photo>img{width:100%;height:100%;border-radius:inherit;object-fit:cover}`,
  `.k-film-mark.k-photo{box-sizing:border-box;place-items:end start;width:min(${u(440)},52svh);aspect-ratio:4/5;overflow:clip;font-size:max(13px,${u(14.5)});color:color-mix(in srgb,var(--k-ground) 70%,transparent)}`,
  `@media (max-width:1023px){.k-film{grid-template-columns:minmax(0,1fr)}.k-film-mark{grid-column:1;grid-row:auto;justify-self:start;width:min(${u(150)},22svh)}}`,
  `@media (max-width:1023px){.k-film-mark.k-photo{width:100%;aspect-ratio:4/3}}@media (max-width:767px){.k-film-mark.k-photo{grid-row:auto;order:9;aspect-ratio:16/10;max-height:40svh}}`,
  `.k-film.k-center{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center}`,
  `.k-film.k-center .k-film-mark{grid-column:1;grid-row:auto;justify-self:center;width:min(${u(220)},28svh)}`,
  `.k-film.k-center .k-lead{margin-inline:auto}`,
  `.k-open{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${u(24)};align-content:center;align-items:end;background:var(--k-ground);color:var(--k-ink)}`,
  `@media (max-width:767px){.k-open{column-gap:0}}`, // on a phone eleven gaps at the opening's own scale outgrew the screen and pushed its words off it (final pass 2026-12-03)
  `.k-open>:first-child{grid-column:1/9}.k-open>:nth-child(2){grid-column:9/13;display:grid;gap:${u(24)};justify-items:start}`,
  `@media (max-width:767px){.k-open{row-gap:${u(32)}}.k-open>:first-child,.k-open>:nth-child(2){grid-column:1/-1}}`,
  // a headline whose lines rise out of masks
  `.k-rise>span{display:block;overflow:clip;padding-block:.1em;margin-block:-.1em}`,
  `.k-rise>span>span{display:block;text-wrap:balance}`,
  `.k-rise>span:nth-child(2){--n:1}.k-rise>span:nth-child(3){--n:2}.k-rise>span:nth-child(4){--n:3}`,
  // the band: two rows of real names, solid and muted, edge to edge
  `.k-band{--k-fg:var(--k-ink);--k-fg2:var(--k-muted,var(--k-ink));overflow:clip;margin-inline:calc(var(--g)*-1);padding-block:${u(40)};color:var(--k-fg)}`,
  `.k-band p{display:flex;width:max-content;margin:0 0 ${u(8)};font-family:var(--k-display,inherit);font-weight:${WEIGHT};letter-spacing:${TRACK};line-height:1.02;font-size:${u(104)}}`,
  `.k-band p>span{flex:none;padding-inline:${u(26)};white-space:nowrap}.k-band p>span:nth-child(even){color:var(--k-fg2)}`,
  `@media (max-width:767px){.k-band p{font-size:${u(46)}}.k-band p>span{padding-inline:${u(14)}}}`,
  // the way in
  `.k-btn{display:inline-flex;align-items:center;justify-content:center;min-height:max(46px,${u(58)});padding-inline:max(22px,${u(30)});border-radius:var(--k-radius,999px);background:var(--k-accent);color:var(--k-on-accent,var(--k-ink));font-size:max(14px,${u(16)});font-weight:600;line-height:1;text-decoration:none;white-space:nowrap;cursor:pointer}`,
  `.k-btn:not(i):not(b){color:var(--k-on-accent,var(--k-ink))}`, // outranks a page's `.k-page a{color:inherit}`, never its own `.x .k-btn` (owner 2026-12-03: white on orange)
  `.k-btn.k-ghost{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}`,
  `.k-btn:focus-visible,.k-faq summary:focus-visible,.k-menu summary:focus-visible,.k-nav a:focus-visible{outline:3px solid currentColor;outline-offset:3px}`,
  `.k-roll{display:block;overflow:clip;height:1.3em;line-height:1.3em}.k-roll>span{display:block!important}`,
  // questions: a plus that turns to a cross, the answer opening by its height
  `.k-faq{border-top:1px solid var(--k-line,color-mix(in srgb,currentColor 18%,transparent));interpolate-size:allow-keywords}`,
  `.k-faq:first-of-type{margin-top:${u(32)}}`,
  `.k-faq summary{display:flex;align-items:center;justify-content:space-between;gap:${u(24)};min-height:44px;padding-block:${u(26)};font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:max(18px,${u(30)});letter-spacing:calc(${TRACK}*.7);line-height:1.1;list-style:none;cursor:pointer}`,
  `.k-faq summary::-webkit-details-marker{display:none}`,
  `.k-faq summary::after{content:"";flex:none;width:max(14px,${u(18)});aspect-ratio:1;background:linear-gradient(currentColor 0 0) center/100% 2px no-repeat,linear-gradient(currentColor 0 0) center/2px 100% no-repeat}`,
  `.k-faq[open] summary::after{transform:rotate(45deg)}`,
  `.k-faq>div{max-width:65ch;padding-bottom:${u(26)}}`,
  // a block as a solid: six faces, shaded flat by side
  `.k-block3{--s:${u(96)};position:relative;display:block;width:var(--s);height:var(--s);transform-style:preserve-3d;transform:perspective(${u(800)}) rotateX(-22deg) rotateY(32deg) translateY(0)}`,
  `.k-block3>i{position:absolute;inset:0;border-radius:calc(var(--s)*.14);background:var(--c,var(--k-accent))}`,
  `.k-block3>i:nth-child(1){transform:translateZ(calc(var(--s)/2))}`,
  `.k-block3>i:nth-child(2){transform:rotateY(180deg) translateZ(calc(var(--s)/2))}`,
  `.k-block3>i:nth-child(3){transform:rotateY(90deg) translateZ(calc(var(--s)/2));background:color-mix(in srgb,var(--c,var(--k-accent)) 82%,#000)}`,
  `.k-block3>i:nth-child(4){transform:rotateY(-90deg) translateZ(calc(var(--s)/2));background:color-mix(in srgb,var(--c,var(--k-accent)) 82%,#000)}`,
  `.k-block3>i:nth-child(5){transform:rotateX(90deg) translateZ(calc(var(--s)/2));background:color-mix(in srgb,var(--c,var(--k-accent)) 80%,#fff)}`,
  `.k-block3>i:nth-child(6){transform:rotateX(-90deg) translateZ(calc(var(--s)/2));background:color-mix(in srgb,var(--c,var(--k-accent)) 68%,#000)}`,
  // the runtime's pieces (design/14 ADR-022): the page is complete without them; each rule only dresses what the runtime adds
  `.k-film>*,.k-open>*{position:relative;z-index:1}`,
  `.k-film>.k-ground,.k-open>.k-ground{position:absolute;inset:0;z-index:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0}`,
  `.k-ground.k-on{opacity:1}`,
  `.k-film>.k-film-mark{z-index:2}.k-film>.k-film-zoom{z-index:3}`,
  `.k-fill.k-js{color:inherit;background:none;animation:none;padding-bottom:0;margin-bottom:0;-webkit-mask-image:none;mask-image:none}`,
  `.k-room.k-js,.k-block3.k-js,.k-band p.k-js{animation:none}`,
  `.k-wordmark{grid-column:1/-1;width:100%;display:flex;flex-wrap:nowrap;margin:calc(var(--gap)*.5) 0 ${u(48)};padding-bottom:.12em;white-space:nowrap;font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:calc((100cqi - var(--g)*2)/(var(--k-chars,6)*.68));line-height:.8;letter-spacing:-.06em}`,
  `.k-ch{display:inline-block;overflow:clip;padding-bottom:.05em;margin-bottom:-.05em}`,
  `.k-loader{--u:max(.8px,calc(100vw/1440));position:fixed;inset:0;z-index:100;display:grid;place-content:center;justify-items:center;gap:${u(22)};padding:${u(24)};text-align:center;font-family:var(--k-display,var(--k-body,system-ui,sans-serif))}@media (max-width:767px){.k-loader{--u:calc(100vw/390)}}.k-loader img{display:block;width:min(${u(160)},30vw);height:auto}.k-loader>span>span{display:inline-block;white-space:nowrap}.k-loader>span>span>span{display:inline-block}`,
  `.k-loader>i{display:block;width:min(${u(160)},40vw);height:2px;transform-origin:left}`,
  // the pinned story: a stage that stays while the page scrolls through it, the steps lit in turn along a rail, the panel changing
  `.k-pin{padding-inline:var(--g)}.k-pin-slide>b{position:relative;padding:.45em .9em;border-radius:var(--k-radius,999px);background:color-mix(in srgb,var(--k-room) 72%,transparent);font-size:max(15px,${u(18)})}.k-pin-stage{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:${u(72)};align-items:start}`,
  `.k-pin-steps{position:relative;display:grid;gap:${u(4)};margin:0;padding:0 0 0 ${u(28)};list-style:none}`,
  `.k-pin-steps::before,.k-pin-steps::after{content:"";position:absolute;left:0;top:${u(10)};bottom:${u(10)};width:max(2px,${u(3)});border-radius:${u(2)};background:var(--k-line)}`,
  `.k-pin-steps::after{background:var(--k-accent);transform-origin:top;transform:scaleY(var(--k-p,0))}`,
  `.k-pin-steps>li{display:grid;gap:${u(5)};padding:${u(14)} ${u(22)};border-radius:var(--k-radius-card,${u(20)})}`,
  `.k-pin-steps>li>b{font-size:max(13px,${u(14.5)});font-weight:${WEIGHT}}`,
  `.k-pin-steps h3{margin:0;font-size:max(17px,${u(24)});font-weight:600}.k-pin-steps p{margin:0}`,
  `.k-pin-panel{position:sticky;top:calc(var(--k-nav-h) + ${u(24)});aspect-ratio:4/5;border-radius:var(--k-radius-card,${u(24)});background:var(--k-room);color:var(--k-ground);overflow:clip}`,
  `.k-pin-slide{position:absolute;inset:0;display:grid;place-items:end start;padding:${u(32)}}.k-pin-slide:not(:first-child){opacity:0}`,
  `.k-pin-panel{max-height:calc(100svh - var(--k-nav-h) - ${u(64)})}.k-pin-slide>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.k-pin-slide:not(:has(>img)){place-items:center;text-align:center;font-family:var(--k-display);font-size:max(24px,calc(var(--u)*40));line-height:1.1;text-wrap:balance}`,
  `@media (max-width:767px){.k-pin-stage{grid-template-columns:minmax(0,1fr)}.k-pin-panel{display:none}}`,
  `.k-pin.k-live{height:calc(var(--k-n,4)*85svh)}`,
  `.k-pin.k-live .k-pin-stage{position:sticky;top:var(--k-nav-h);height:calc(100svh - var(--k-nav-h));align-items:center;perspective:${u(1800)}}`,
  `.k-pin.k-live .k-pin-panel{position:relative;top:auto;transform-style:preserve-3d}`,
  `.k-pin.k-live .k-pin-slide{opacity:0}.k-pin.k-live .k-pin-slide.k-on{opacity:1}`,
  `.k-pin.k-live .k-pin-steps>li.k-on{background:var(--k-surface);box-shadow:0 0 0 1px var(--k-line),0 ${u(14)} ${u(30)} ${u(-20)} color-mix(in srgb,var(--k-room) 35%,transparent)}`,
  `.k-pin.k-live .k-pin-steps>li>b{color:var(--k-muted)}.k-pin.k-live .k-pin-steps>li.k-on>b{color:var(--k-ink)}`,
  // CLS .058 on grotesk: the step text keeps its height, only its opacity changes
  `.k-pin.k-live .k-pin-steps>li:not(.k-on) p{opacity:0}.k-pin.k-live .k-pin-steps>li.k-on p{opacity:1}`,
  `.k-deck{display:flex;gap:${u(12)};margin:0;padding:0 0 ${u(16)};list-style:none;overflow-x:auto;scroll-snap-type:x mandatory}`,
  `.k-deck>*{flex:none;box-sizing:border-box;width:min(${u(300)},78vw);min-height:${u(400)};padding:${u(28)};scroll-snap-align:center;border-radius:var(--k-radius-card,${u(30)});background:var(--k-surface);box-shadow:0 0 0 1px var(--k-line),0 ${u(30)} ${u(60)} ${u(-30)} color-mix(in srgb,var(--k-room) 50%,transparent)}`,
  `.k-deck h3,.k-stack h3{overflow-wrap:anywhere;text-wrap:balance;font-size:max(18px,${u(26)})}`,
  `.k-stack h3{font-family:var(--k-display,inherit);font-weight:var(--k-display-weight,600);letter-spacing:var(--k-track,0);font-size:max(26px,${u(56)});line-height:1.05;margin:0}.k-stack p{max-width:48ch;margin:0}`,
  `.k-deck.k-live{position:relative;display:block;height:${u(480)};overflow:visible;perspective:${u(1800)}}`,
  `.k-deck.k-live>*{position:absolute;left:50%;top:50%;width:${u(300)};height:${u(400)};min-height:0;margin:${u(-200)} 0 0 ${u(-150)};transform-style:preserve-3d}`,
  `.k-stack>*{position:sticky;box-sizing:border-box;min-height:${u(220)};display:grid;align-content:space-between;gap:${u(24)};margin-bottom:${u(40)};padding:${u(36)};border-radius:var(--k-radius-card,${u(28)});background:var(--k-surface);box-shadow:0 0 0 1px var(--k-line),0 ${u(34)} ${u(70)} ${u(-40)} color-mix(in srgb,var(--k-room) 45%,transparent)}`,
  `.k-stack>:nth-child(1){top:calc(var(--k-nav-h) + ${u(24)})}.k-stack>:nth-child(2){top:calc(var(--k-nav-h) + ${u(48)})}.k-stack>:nth-child(3){top:calc(var(--k-nav-h) + ${u(72)})}.k-stack>:nth-child(4){top:calc(var(--k-nav-h) + ${u(96)})}.k-stack>:nth-child(n+5){top:calc(var(--k-nav-h) + ${u(120)})}`,
  `.k-index{position:relative}.k-index.k-js .k-row{position:relative;overflow:clip;border-top:0}`,
  `.k-rule{position:absolute;left:0;right:0;top:0;height:1px;background:var(--k-line);transform-origin:left}`,
  `.k-follow{position:absolute;left:0;top:0;z-index:5;display:grid;place-items:center;width:${u(260)};height:${u(300)};margin:${u(-150)} 0 0 ${u(-130)};padding:${u(20)};box-sizing:border-box;border-radius:var(--k-radius-card,${u(30)});background:var(--k-accent);color:var(--k-on-accent);font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:${u(30)};letter-spacing:${TRACK};line-height:1;text-align:center;pointer-events:none;opacity:0;scale:.5}`,
  `.k-follow.k-on{opacity:1;scale:1}`,
  `@media (hover:none){.k-follow{display:none}}`,
  // the phone menu opens as a circle growing from its button, the rows rising in turn, numbered (Nav.tsx)
  `.k-menu .k-nav-links{counter-reset:k}.k-menu .k-nav-links a{counter-increment:k;display:flex;align-items:center;gap:${u(14)};min-height:44px;font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:clamp(24px,7vw,48px);letter-spacing:${TRACK};line-height:1.05}`,
  `.k-menu .k-nav-links a::before{content:"0" counter(k);width:2.2em;font-family:var(--k-body,inherit);font-size:12.5px;font-weight:600;letter-spacing:0;color:var(--k-accent)}`,
  `.k-menu .k-nav-links a:nth-child(2){--n:1}.k-menu .k-nav-links a:nth-child(3){--n:2}.k-menu .k-nav-links a:nth-child(4){--n:3}.k-menu .k-nav-links a:nth-child(n+5){--n:4}`,
  // the page plan's layouts (site-layouts.ts, ADR-026): one section wrapper and one section header, then each layout's own grid
  `.k-sec{box-sizing:border-box;min-width:0;margin:0;padding:0;list-style:none}.k-page>.k-sec{padding:calc(var(--gap)*.6) var(--g)}`,
  `.k-head{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${u(24)};row-gap:${u(20)};align-items:end;margin:0 0 ${u(56)}}.k-head>*{grid-column:1/-1;min-width:0;margin:0}.k-head>.k-eyebrow{justify-self:start}.k-head>h2{grid-column:1/8}.k-head>h2+p{grid-column:8/13}`,
  `.k-head.k-center{justify-items:center;text-align:center}.k-head.k-center>*,.k-head.k-center>h2+p{grid-column:2/12}.k-head.k-center>.k-eyebrow{justify-self:center}`,
  `@media (max-width:767px){.k-head{margin-bottom:${u(32)}}.k-head>h2,.k-head>h2+p,.k-head.k-center>*,.k-head.k-center>h2+p{grid-column:1/-1}}`,
  // hero bleed: the words sit on a solid room scrim at the photo's foot, never on the bare photo; on a phone they move under it
  `.k-hero{position:relative;display:grid;grid-template-columns:minmax(0,1fr);overflow:clip;border-radius:var(--k-radius-card,${u(40)});background:var(--k-room);color:var(--k-ground);--k-muted:color-mix(in srgb,var(--k-ground) 72%,var(--k-room))}`,
  `.k-hero>*{grid-area:1/1;min-width:0}.k-hero>.k-shot{width:100%;max-height:calc(100svh - var(--k-nav-h));aspect-ratio:16/9;border-radius:0}.k-nav+.k-hero{border-start-start-radius:0;border-start-end-radius:0}`,
  `.k-hero>div{position:relative;z-index:1;align-self:end;padding:${u(200)} var(--g) ${u(56)};background:linear-gradient(to top,color-mix(in srgb,var(--k-room) 88%,transparent) calc(100% - ${u(160)}),transparent)}.k-hero>div>*{max-width:${u(960)};margin-block:0}.k-hero>div>*+*{margin-block-start:${u(24)}}.k-hero>div>div{display:flex;flex-wrap:wrap;gap:${u(12)}}.k-hero .k-d1{font-size:${u(96)}}`,
  `@media (max-width:767px){.k-hero>.k-shot{aspect-ratio:4/5;max-height:62svh}.k-hero>div{grid-area:2/1;padding:${u(28)} var(--g) ${u(40)};background:none}.k-hero .k-d1{font-size:${u(46)}}}`,
  // photo band: edge to edge inside a flow, inside the gutters on a phone
  `.k-shot.k-bleed{position:relative}.k-flow>.k-shot.k-bleed{margin-inline:calc(var(--g)*-1)}`,
  `.k-shot.k-bleed>figcaption{position:absolute;left:var(--g);bottom:${u(24)};max-width:calc(100% - var(--g)*2);padding:.45em .9em;border-radius:var(--k-radius,999px);background:color-mix(in srgb,var(--k-room) 82%,transparent);color:var(--k-ground);font-size:max(13px,${u(15)})}`,
  `@media (max-width:767px){.k-shot.k-bleed{aspect-ratio:4/3}.k-flow>.k-shot.k-bleed{margin-inline:0}.k-shot.k-bleed>figcaption{left:${u(12)};bottom:${u(12)}}}`,
  // feature split: exactly two children, so no row is ever half empty; a lone child spans the middle
  `.k-split{--m:1/6;--t:7/13;display:grid;grid-template-columns:repeat(12,minmax(0,1fr))!important;column-gap:${u(24)};row-gap:${u(32)};align-items:center}.k-split.k-even{--m:1/7;--t:8/13}.k-split.k-flip{--m:8/13;--t:1/7}.k-split.k-even.k-flip{--m:7/13;--t:1/6}`,
  `.k-split>*{min-width:0;margin:0}.k-split>:first-child{grid-row:1;grid-column:var(--m)}.k-split>:last-child{grid-row:1;grid-column:var(--t)}.k-split>:only-child{grid-column:2/12}.k-split>:nth-child(n+3){grid-row:auto;grid-column:1/-1}`,
  `.k-split>.k-tint{display:grid;align-content:end;min-height:${u(420)};padding:${u(40)}}`,
  `@media (max-width:767px){.k-split,.k-split.k-even,.k-split.k-flip,.k-split.k-even.k-flip{--m:1/-1;--t:1/-1}.k-split>:last-child:not(:only-child){grid-row:2}.k-split>:only-child{grid-column:1/-1}.k-split>.k-shot:first-child{aspect-ratio:4/3}.k-split>.k-tint{min-height:0}}`,
  // product cards: one subgrid, so titles, lines, prices and buttons share rows across a set; a flex column where subgrid is missing
  `.k-cards{display:grid;grid-template-columns:repeat(var(--k-n,3),minmax(0,1fr));gap:${u(48)} ${u(24)};margin:0;padding:0;list-style:none}.k-cards:has(>li:nth-child(4):last-child){--k-n:4}.k-cards:has(>li:nth-child(2):last-child){--k-n:2}`,
  `.k-cards>li{display:flex;flex-direction:column;gap:${u(12)};min-width:0}.k-cards>li>*{margin:0}.k-cards>li>.k-price{margin-top:auto}.k-cards>li>.k-btn{align-self:start}`,
  `@supports (grid-template-rows:subgrid){.k-cards>li{display:grid;grid-template-rows:subgrid;grid-row:span 4;row-gap:${u(12)}}.k-cards>li:has(>.k-shot){grid-row:span 5}.k-cards>li>.k-price{margin-top:0;align-self:end}.k-cards>li>.k-btn{justify-self:start}}`,
  `.k-cards h3,.k-list h3{font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:max(19px,${u(26)});letter-spacing:calc(${TRACK}*.5);line-height:1.15;text-wrap:balance;overflow-wrap:break-word}.k-price{font-weight:600;font-variant-numeric:tabular-nums}`,
  `@media (max-width:1023px){.k-cards:has(>li:nth-child(4):last-child){--k-n:2}}@media (max-width:767px){.k-cards{grid-template-columns:minmax(0,1fr)}.k-cards>li>.k-shot{aspect-ratio:4/3}}`,
  // price list: name, detail and price on one twelve-column row; on a phone the name and price share a line, the detail below
  `.k-list>.k-row{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:${u(24)};align-items:baseline}.k-list>.k-row>*{grid-column:5/10;min-width:0;margin:0}.k-list>.k-row>:first-child{grid-column:1/5}.k-list>.k-row>.k-price{grid-column:10/13;text-align:end}.k-list>.k-row:last-child{border-bottom:1px solid var(--k-line)}`,
  `@media (max-width:767px){.k-list>.k-row{grid-template-columns:minmax(0,1fr) max-content;column-gap:${u(16)};row-gap:${u(6)}}.k-list>.k-row>*{grid-column:1/-1}.k-list>.k-row>:first-child{grid-column:1;grid-row:1}.k-list>.k-row>.k-price{grid-column:2;grid-row:1}}`,
  // facts strip: equal columns whatever the count, the figure above its label
  `.k-facts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:${u(32)} ${u(24)}}.k-facts>div{display:flex;flex-direction:column-reverse;justify-content:flex-end;gap:${u(10)};min-width:0;padding-top:${u(20)};border-top:1px solid var(--k-line)}`,
  `.k-facts dt{color:var(--k-muted,inherit)}.k-facts dd{margin:0;font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:${u(64)};letter-spacing:${TRACK};line-height:1;font-variant-numeric:tabular-nums;overflow-wrap:break-word}`,
  `@media (max-width:767px){.k-facts{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))}.k-facts dd{font-size:${u(40)}}}`,
  // footer: four columns, then the legal line under a hairline
  `.k-foot{--k-muted:color-mix(in srgb,var(--k-ground) 72%,var(--k-room));display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:${u(40)} ${u(24)};align-items:start;padding:var(--gap) var(--g) ${u(32)};border-radius:var(--k-radius-card,${u(40)}) var(--k-radius-card,${u(40)}) 0 0;background:var(--k-room);color:var(--k-ground);font-size:max(15px,${u(16)})}`,
  `.k-foot>*{min-width:0;margin:0}.k-foot h2,.k-foot h3{margin:0 0 ${u(12)};font-size:max(13px,${u(14.5)});font-weight:600;color:var(--k-muted)}.k-foot nav{display:grid;justify-items:start}.k-foot nav a,.k-foot>div a{display:flex;align-items:center;width:fit-content;min-height:44px}.k-foot>.k-dl{margin:0}`,
  `.k-foot>:only-child{grid-column:1/-1}`, // one wrapper in the footer takes its width, not a quarter (owner 2026-12-03)
  `.k-foot{background:color-mix(in srgb,var(--k-room) 86%,var(--k-accent));box-shadow:inset 0 2px 0 color-mix(in srgb,var(--k-accent) 80%,transparent)}.k-page footer:not(.k-foot){box-shadow:inset 0 2px 0 color-mix(in srgb,var(--k-accent) 80%,transparent)}`, // the footer reads as its own end of the page (owner 2026-12-03)
  `.k-foot .k-dl{grid-template-columns:minmax(0,1fr);row-gap:${u(4)};margin:0}.k-foot .k-dl dd+dt{margin-top:${u(10)}}.k-foot .k-eyebrow{margin:0 0 ${u(12)}}.k-foot>:not(nav)>*+*{margin-top:${u(10)}}.k-foot>nav:not(:has(>h2)):not(:has(>h3)){margin-top:calc((1lh - 44px)/2)}`, // labels over their values, never jammed (owner 2026-12-03: Petal Post)
  `@media (max-width:767px){.k-page footer nav a{display:flex;align-items:center;width:fit-content;min-height:44px}.k-page footer li>a{display:flex;align-items:center;width:fit-content;min-height:44px}.k-page footer div>a{display:flex;align-items:center;width:fit-content;min-height:44px}}`, // a page's own footer links are thumb-sized too (owner 2026-12-03)
  `.k-foot>.k-legal,.k-foot>.k-wordmark{grid-column:1/-1}.k-legal{padding-top:${u(24)};border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);color:var(--k-muted,inherit);font-size:max(13px,${u(14)})}`,
  `@media (max-width:767px){.k-foot{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:479px){.k-foot{grid-template-columns:minmax(0,1fr)}}`,
  // scroll moments (ADR-028): the gallery is a swipe row, pinned and slid sideways only by the scroll timeline below; parallax and reveal are stills here
  `.k-gallery{--k-gh:min(${u(640)},calc(100svh - var(--k-nav-h) - ${u(150)}))}.k-page>.k-gallery{padding-inline:0}.k-flow>.k-gallery{margin-inline:calc(var(--g)*-1)}.k-gallery>*{padding-inline:var(--g)}`,
  `.k-gallery>ul{display:flex;gap:${u(24)};margin:0;padding-block:0 ${u(16)};list-style:none;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scroll-padding-inline:var(--g);scrollbar-width:thin}.k-rail>ol:focus-visible{outline:3px solid var(--k-accent);outline-offset:2px}`,
  `.k-gallery>ul>li{flex:none;display:flex;flex-direction:column;align-items:start;gap:${u(12)};width:min-content;margin:0;scroll-snap-align:start}.k-gallery>ul>li>*{margin:0}.k-gallery .k-shot{height:var(--k-gh);width:auto;max-width:86cqi}`,
  `@media (max-width:767px){.k-gallery{--k-gh:min(${u(440)},56svh)}}`,
  // motion: only with no reduced-motion preference; every keyframe animates from, so the page without it is the finished page
  `${RM}{`,
  `@keyframes k-mark{from{opacity:0;transform:translateY(${u(48)})}}`,
  `.k-film-mark{animation:k-mark .9s ${E} backwards}`,
  `@keyframes k-float{to{translate:0 ${u(-12)}}}.k-film-mark:not(.k-photo) img{animation:k-float 5.5s ease-in-out infinite alternate}`,
  `@keyframes k-in{from{opacity:0;transform:translateY(18px)}}`,
  `.k-film>:not(.k-film-mark):not(h1),.k-open>:nth-child(2)>*{animation:k-in .85s ${E} 1s backwards}`,
  // landing: lead at the lines +.4s, the action +.55s (Hero.tsx)
  `.k-film>.k-lead,.k-open>:nth-child(2)>.k-lead{animation-delay:.85s}`,
  `@keyframes k-pulse{40%{transform:scale(.55);opacity:.5}70%{transform:scale(1.1)}}`,
  `.k-eyebrow::before{animation:k-pulse 2.8s ${E} infinite}`,
  `@keyframes k-up{from{transform:translateY(110%)}}`,
  `.k-film-pre>:not(.k-film-mark):not(.k-ground){visibility:hidden;animation:k-vis 0s 6s forwards}@keyframes k-vis{to{visibility:visible}}`,
  `.k-follow{transition:opacity 350ms ${E},scale 350ms ${E}}.k-index .k-row>:first-child{transition:translate 500ms ${E}}.k-index .k-row:hover>:first-child{translate:calc(var(--u)*24) 0}`,
  `.k-ground{transition:opacity 800ms ease}`,
  `.k-nav{transition:background-color 300ms ease,color 300ms ease,box-shadow 300ms ease}`,
  `.k-pin-slide{transition:opacity 450ms ${E},transform 450ms ${E}}.k-pin-steps>li{transition:background-color 300ms ease,box-shadow 300ms ease}.k-pin-steps>li>b{transition:color 300ms ease}.k-pin-steps p{transition:opacity 350ms ease}`,
  `@media (max-width:767px){.k-menu[open] .k-nav-links{animation:k-circle .7s ${EB}}.k-menu[open] .k-nav-links a{animation:k-row .7s ${E} backwards;animation-delay:calc(.2s + var(--n,0)*.05s)}}`,
  `@keyframes k-circle{from{clip-path:circle(0% at calc(100% - 40px) 0)}to{clip-path:circle(150% at calc(100% - 40px) 0)}}@keyframes k-row{from{opacity:0;transform:translateY(24px)}}`,
  `${VIEW}{`,
  // a line's own entry is one line tall, so the rise ended at the window's foot unseen (owner 2026-12-03); it spans the lower third now
  `.k-rise>span>span{animation:k-up linear both;animation-timeline:view();animation-range:cover 0% cover 14%}`,
  `.k-rise>span:nth-child(2)>span{animation-range:cover 3% cover 17%}`,
  `.k-rise>span:nth-child(3)>span{animation-range:cover 6% cover 20%}`,
  `.k-rise>span:nth-child(n+4)>span{animation-range:cover 9% cover 23%}`,
  `@keyframes k-open{from{clip-path:inset(6% 4% 0 4% round ${u(56)})}to{clip-path:inset(0 0 0 0 round var(--k-radius-card,${u(40)}))}}`,
  `.k-room{animation:k-open linear both;animation-timeline:view();animation-range:entry 0% entry 80%}`,
  `@keyframes k-l{to{transform:translateX(-35%)}}@keyframes k-r{from{transform:translateX(-35%)}}`,
  `.k-band p:nth-child(odd){animation:k-l linear both;animation-timeline:view();animation-range:cover}`,
  `.k-band p:nth-child(even){animation:k-r linear both;animation-timeline:view();animation-range:cover}`,
  `@keyframes k-fill{from{background-position:0 100%}to{background-position:0 0}}`,
  `.k-fill{--k-on:var(--k-fill-on,var(--k-ink));padding-bottom:.14em;margin-bottom:-.14em;color:transparent;-webkit-background-clip:text;background-clip:text;background-size:100% 300%;background-image:linear-gradient(180deg,var(--k-on) 0,var(--k-on) 30%,color-mix(in srgb,var(--k-on) 50%,transparent) 70%,color-mix(in srgb,var(--k-on) 50%,transparent) 100%);animation:k-fill linear both;animation-timeline:view();animation-range:entry 30% cover 45%}`,
  // the other two kinds the runtime draws by class, here as CSS stills: a hard-edge sweep and a dimmed text unmasked (Bits.tsx Fill)
  `@media (min-width:768px){.k-gallery{view-timeline:--k-gallery block;height:calc(100svh + var(--k-n,3)*30svh);overflow-x:clip}.k-gallery:has(>ul>li:nth-child(4)){--k-n:4}.k-gallery:has(>ul>li:nth-child(5)){--k-n:5}.k-gallery>ul{position:sticky;top:calc(var(--k-nav-h) + ${u(32)});width:max-content;overflow:visible;animation:k-gallery linear both;animation-timeline:--k-gallery;animation-range:contain 0% contain 100%}}`,
  `@keyframes k-gallery{to{transform:translateX(min(0px,calc(100cqi - 100%)))}}`,
  `.k-shot.k-parallax{view-timeline:--k-parallax block}.k-shot.k-parallax>img{animation:k-parallax linear both;animation-timeline:--k-parallax;animation-range:cover}`,
  `@keyframes k-parallax{from{transform:translateY(-8%) scale(1.2)}to{transform:translateY(8%) scale(1.2)}}`,
  `.k-shot.k-reveal{view-timeline:--k-reveal block;animation:k-reveal linear both;animation-timeline:--k-reveal;animation-range:entry 0% cover 50%}.k-shot.k-reveal>img{animation:k-reveal-img linear both;animation-timeline:--k-reveal;animation-range:entry 0% cover 50%}`,
  `@keyframes k-reveal{from{clip-path:inset(14% 18% round ${u(240)})}to{clip-path:inset(0 round var(--k-radius-card,${u(24)}))}}@keyframes k-reveal-img{from{transform:scale(1.3)}}`,
  `}`,
  `.k-film .k-rise>span>span,.k-open .k-rise>span>span{animation:k-up 1.05s ${E} backwards;animation-delay:calc(.45s + var(--n,0)*.11s)}`,
  `.k-hero .k-rise>span>span{animation:k-up 1.05s ${E} backwards;animation-delay:calc(.25s + var(--n,0)*.11s)}.k-hero>div>:not(h1){animation:k-in .85s ${E} .7s backwards}`,
  `@keyframes k-bob{to{transform:perspective(${u(800)}) rotateX(-22deg) rotateY(92deg) translateY(calc(var(--s)*-.22))}}`,
  `.k-block3{animation:k-bob var(--d,9s) ease-in-out infinite alternate}`,
  `.k-btn{transition:transform 200ms ${E},box-shadow 200ms ease}.k-btn:active{transform:scale(.97)}`,
  `.k-roll>span{transition:transform 420ms ${E}}`,
  `@media (hover:hover){.k-btn:hover .k-roll>span{transform:translateY(-100%)}.k-btn{transition:transform 200ms ${E},box-shadow 200ms ease,background-color 200ms ease}.k-btn:hover{background:color-mix(in srgb,var(--k-accent) 84%,var(--k-ink,#000));box-shadow:0 ${u(14)} ${u(30)} ${u(-14)} color-mix(in srgb,var(--k-accent) 70%,transparent)}.k-btn.k-ghost:hover{background:color-mix(in srgb,currentColor 10%,transparent)}}`,
  // three button hovers, one a brand (withPress): the label rolls (the default), the button lifts, or an arrow slides in (owner 2026-12-03: every site's buttons moved alike)
  `@media (hover:hover){.k-press-lift .k-btn:not(.k-ghost):hover .k-roll>span,.k-press-arrow .k-btn:not(.k-ghost):hover .k-roll>span{transform:none}.k-press-lift .k-btn:not(.k-ghost),.k-press-arrow .k-btn:not(.k-ghost){transition:box-shadow 260ms ease,background-color 200ms ease,translate 300ms ${E}}.k-press-lift .k-btn:not(.k-ghost):hover{translate:0 ${u(-3)};box-shadow:0 ${u(18)} ${u(34)} ${u(-16)} color-mix(in srgb,var(--k-accent) 75%,transparent)}.k-press-arrow .k-btn:not(.k-ghost){position:relative}.k-press-arrow .k-roll{transition:translate 300ms ${E}}.k-press-arrow .k-btn:not(.k-ghost):hover .k-roll{translate:-.55em 0}.k-press-arrow .k-btn:not(.k-ghost)::after{content:"→";position:absolute;right:.85em;opacity:0;translate:-.4em 0;transition:opacity 220ms ease,translate 300ms ${E}}.k-press-arrow .k-btn:not(.k-ghost):hover::after{opacity:1;translate:0 0}}`,
  `.k-faq summary::after{transition:transform 300ms ${E}}`,
  `@supports (selector(::details-content)){.k-faq::details-content{block-size:0;overflow:clip;transition:block-size 380ms ${E},content-visibility 380ms allow-discrete}.k-faq[open]::details-content{block-size:auto}}`,
  `}`,
  // a band's top edge curved, dipped, tilted or waved by brand, a mask so the room's opening clip still runs (client 2026-12-05)
  `.k-page{--k-edge-h:max(28px,${u(64)})}.k-edge-arch .k-room,.k-edge-arch .k-plane,.k-edge-arch .k-foot,.k-edge-dip .k-room,.k-edge-dip .k-plane,.k-edge-dip .k-foot,.k-edge-tilt .k-room,.k-edge-tilt .k-plane,.k-edge-tilt .k-foot,.k-edge-wave .k-room,.k-edge-wave .k-plane,.k-edge-wave .k-foot{border-top:var(--k-edge-h) solid transparent!important;background-clip:border-box!important;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}.k-edge-arch .k-foot,.k-edge-dip .k-foot,.k-edge-tilt .k-foot,.k-edge-wave .k-foot{box-shadow:none!important}`,
  `.k-edge-arch .k-room,.k-edge-arch .k-plane,.k-edge-arch .k-foot{-webkit-mask-image:radial-gradient(75% var(--k-edge-h) at 50% var(--k-edge-h),#000 99%,transparent 100%),linear-gradient(#000 0 0);mask-image:radial-gradient(75% var(--k-edge-h) at 50% var(--k-edge-h),#000 99%,transparent 100%),linear-gradient(#000 0 0);-webkit-mask-size:100% calc(var(--k-edge-h)*2),100% 100%;mask-size:100% calc(var(--k-edge-h)*2),100% 100%;-webkit-mask-position:0 0,0 calc(var(--k-edge-h) - 1px);mask-position:0 0,0 calc(var(--k-edge-h) - 1px)}`,
  `.k-edge-dip .k-room,.k-edge-dip .k-plane,.k-edge-dip .k-foot{-webkit-mask-image:radial-gradient(75% var(--k-edge-h) at 50% 0,transparent 99%,#000 100%),linear-gradient(#000 0 0);mask-image:radial-gradient(75% var(--k-edge-h) at 50% 0,transparent 99%,#000 100%),linear-gradient(#000 0 0);-webkit-mask-size:100% var(--k-edge-h),100% 100%;mask-size:100% var(--k-edge-h),100% 100%;-webkit-mask-position:0 0,0 calc(var(--k-edge-h) - 1px);mask-position:0 0,0 calc(var(--k-edge-h) - 1px)}`,
  `.k-edge-tilt .k-room,.k-edge-tilt .k-plane,.k-edge-tilt .k-foot{-webkit-mask-image:conic-gradient(#000 0 0),linear-gradient(to bottom right,transparent 49.6%,#000 50.4%);mask-image:conic-gradient(#000 0 0),linear-gradient(to bottom right,transparent 49.6%,#000 50.4%);-webkit-mask-size:100% 100%,100% var(--k-edge-h);mask-size:100% 100%,100% var(--k-edge-h);-webkit-mask-position:0 calc(var(--k-edge-h) - 1px),0 0;mask-position:0 calc(var(--k-edge-h) - 1px),0 0}`,
  `.k-edge-wave .k-room,.k-edge-wave .k-plane,.k-edge-wave .k-foot{-webkit-mask-image:radial-gradient(circle at 50% 0,transparent 70%,#000 71%),linear-gradient(#000 0 0);mask-image:radial-gradient(circle at 50% 0,transparent 70%,#000 71%),linear-gradient(#000 0 0);-webkit-mask-size:calc(var(--k-edge-h)*1.6) var(--k-edge-h),100% 100%;mask-size:calc(var(--k-edge-h)*1.6) var(--k-edge-h),100% 100%;-webkit-mask-repeat:repeat-x,no-repeat;mask-repeat:repeat-x,no-repeat;-webkit-mask-position:0 0,0 calc(var(--k-edge-h) - 1px);mask-position:0 0,0 calc(var(--k-edge-h) - 1px)}`,
  // the landing's pieces for sites (client 2026-12-04)
  `.k-mark{display:inline-block;padding:0 .14em;margin:0 .02em;border-radius:.14em;background:var(--k-accent);color:var(--k-on-accent,var(--k-ink))}`,
  `.k-meter{display:block;height:max(6px,${u(10)});border-radius:var(--k-radius);background:color-mix(in srgb,currentColor 12%,transparent);overflow:clip;view-timeline:--k-meter block}.k-meter>i{display:block;height:100%;border-radius:inherit;background:var(--k-accent);transform-origin:left;transform:scaleX(var(--k-v,1))}`,
  `.k-dg{display:inline-block;height:1lh;overflow:clip;vertical-align:top;font-variant-numeric:tabular-nums}.k-dg>span{display:block}.k-dg>span>span{display:block;height:1lh}`,
  `.k-tier{position:relative;overflow:clip;border-radius:var(--k-radius-card,${u(30)});background:color-mix(in srgb,var(--k-accent) 6%,var(--k-surface));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--k-accent) 34%,var(--k-line)),0 ${u(30)} ${u(60)} ${u(-40)} color-mix(in srgb,var(--k-room) 35%,transparent)}`,
  `.k-tier::after{content:"";position:absolute;inset:0 0 auto 0;height:6px;background:var(--k-accent);pointer-events:none}.k-tier:hover{box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--k-accent) 70%,var(--k-line)),0 ${u(40)} ${u(80)} ${u(-40)} color-mix(in srgb,var(--k-room) 45%,transparent)}`,
  // the bar as the landing's (client 2026-12-04: "top bar … very boring")
  `.k-nav-links a{position:relative}.k-nav-links a::after{content:"";position:absolute;left:0;right:0;bottom:max(6px,calc(50% - .85em));height:2px;border-radius:2px;background:var(--k-accent);transform:scaleX(0);transform-origin:left}.k-nav-links a:hover::after,.k-nav-links a:focus-visible::after,.k-nav-links a[aria-current]::after{transform:scaleX(1)}`,
  `.k-press-fill .k-btn:not(.k-ghost){position:relative;isolation:isolate;overflow:clip}.k-press-fill .k-btn:not(.k-ghost)::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--k-ink);transform:scaleY(0);transform-origin:bottom}`,
  `${RM}{`,
  `.k-tier{transition:box-shadow 260ms ${E}}`,
  `.k-nav-links a::after{transition:transform 320ms ${E}}.k-nav{transition:transform 450ms ${E}}.k-nav.k-away{transform:translateY(-100%)}`,
  `@media (min-width:768px){.k-nav>.k-nav-links a{animation:k-in .8s ${E} backwards;animation-delay:calc(.15s + var(--n,0)*.06s)}}`,
  `@media (hover:hover){.k-press-fill .k-btn:not(.k-ghost):hover .k-roll>span{transform:none}.k-press-fill .k-btn:not(.k-ghost)::before{transition:transform 420ms ${E}}.k-press-fill .k-btn:not(.k-ghost){transition:color 250ms ease}.k-press-fill .k-btn:not(.k-ghost):hover{color:var(--k-ground);box-shadow:none}.k-press-fill .k-btn:not(.k-ghost):hover::before{transform:scaleY(1)}}`,
  // React Bits presses the runtime draws (k-press-star, -glare, -magnet, -spark, -specular, -glow; client 2026-12-04): its label stays; BorderGlow's look
  `@media (hover:hover){.k-rb:hover .k-roll>span{transform:none}}.k-bglow{--k-edge:0;--k-angle:45deg;--k-g1:var(--k-accent);--k-g2:color-mix(in srgb,var(--k-accent) 55%,#fff);--k-g3:color-mix(in srgb,var(--k-accent) 65%,var(--k-ink,#000));--k-gc:var(--k-accent)}.k-btn.k-bglow:hover{background:var(--k-card)}`,
  `.k-bglow::before,.k-bglow::after,.k-bglow>.k-bglow-e{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;transition:opacity .25s ease-out}.k-bglow:not(:hover)::before,.k-bglow:not(:hover)::after,.k-bglow:not(:hover)>.k-bglow-e{opacity:0;transition:opacity .75s ease-in-out}`,
  `.k-bglow::before{border:1px solid transparent;background:linear-gradient(var(--k-card) 0 100%) padding-box,radial-gradient(at 80% 55%,var(--k-g1) 0px,transparent 50%) border-box,radial-gradient(at 69% 34%,var(--k-g2) 0px,transparent 50%) border-box,radial-gradient(at 8% 6%,var(--k-g3) 0px,transparent 50%) border-box,radial-gradient(at 41% 38%,var(--k-g1) 0px,transparent 50%) border-box,radial-gradient(at 86% 85%,var(--k-g2) 0px,transparent 50%) border-box,radial-gradient(at 82% 18%,var(--k-g3) 0px,transparent 50%) border-box,radial-gradient(at 51% 4%,var(--k-g2) 0px,transparent 50%) border-box,linear-gradient(var(--k-g1) 0 100%) border-box;opacity:calc((var(--k-edge) - 50)/50);mask-image:conic-gradient(from var(--k-angle) at center,black 25%,transparent 40%,transparent 60%,black 75%)}`,
  `.k-bglow::after{border:1px solid transparent;background:radial-gradient(at 80% 55%,var(--k-g1) 0px,transparent 50%) padding-box,radial-gradient(at 69% 34%,var(--k-g2) 0px,transparent 50%) padding-box,radial-gradient(at 8% 6%,var(--k-g3) 0px,transparent 50%) padding-box,radial-gradient(at 41% 38%,var(--k-g1) 0px,transparent 50%) padding-box,radial-gradient(at 86% 85%,var(--k-g2) 0px,transparent 50%) padding-box,radial-gradient(at 82% 18%,var(--k-g3) 0px,transparent 50%) padding-box,radial-gradient(at 51% 4%,var(--k-g2) 0px,transparent 50%) padding-box,linear-gradient(var(--k-g1) 0 100%) padding-box;mask-image:conic-gradient(black 0 0),radial-gradient(ellipse at 50% 50%,black 40%,transparent 65%),radial-gradient(ellipse at 66% 66%,black 5%,transparent 40%),radial-gradient(ellipse at 33% 33%,black 5%,transparent 40%),radial-gradient(ellipse at 66% 33%,black 5%,transparent 40%),radial-gradient(ellipse at 33% 66%,black 5%,transparent 40%),conic-gradient(from var(--k-angle) at center,transparent 5%,black 15%,black 85%,transparent 95%);mask-composite:subtract,add,add,add,add,add;opacity:calc(.5*(var(--k-edge) - 50)/50);mix-blend-mode:soft-light}`,
  `.k-bglow>.k-bglow-e{inset:-40px;mask-image:conic-gradient(from var(--k-angle) at center,black 2.5%,transparent 10%,transparent 90%,black 97.5%);opacity:calc((var(--k-edge) - 30)/70);mix-blend-mode:plus-lighter}.k-bglow-light::after,.k-bglow-light>.k-bglow-e{mix-blend-mode:normal}`,
  `.k-bglow>.k-bglow-e::before{content:"";position:absolute;inset:40px;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--k-gc),inset 0 0 1px 0 color-mix(in srgb,var(--k-gc) 60%,transparent),inset 0 0 3px 0 color-mix(in srgb,var(--k-gc) 50%,transparent),inset 0 0 6px 0 color-mix(in srgb,var(--k-gc) 40%,transparent),inset 0 0 15px 0 color-mix(in srgb,var(--k-gc) 30%,transparent),inset 0 0 25px 2px color-mix(in srgb,var(--k-gc) 20%,transparent),inset 0 0 50px 2px color-mix(in srgb,var(--k-gc) 10%,transparent),0 0 1px 0 color-mix(in srgb,var(--k-gc) 60%,transparent),0 0 3px 0 color-mix(in srgb,var(--k-gc) 50%,transparent),0 0 6px 0 color-mix(in srgb,var(--k-gc) 40%,transparent),0 0 15px 0 color-mix(in srgb,var(--k-gc) 30%,transparent),0 0 25px 2px color-mix(in srgb,var(--k-gc) 20%,transparent),0 0 50px 2px color-mix(in srgb,var(--k-gc) 10%,transparent)}`,
  `${VIEW}{.k-meter>i{animation:k-meter linear both;animation-timeline:--k-meter;animation-range:entry 30% cover 45%}@keyframes k-meter{from{transform:scaleX(0)}}}`,
  `}`,
  // the owner's style and motion references (2026-12-05): a sideways rail, spotlight cards, a flip card, a mesh ground, an orbit
  `.k-flow>.k-rail{margin-inline:calc(var(--g)*-1)}.k-page>.k-rail{padding-inline:0}.k-rail>*{padding-inline:var(--g)}`,
  `.k-rail>ol{display:flex;gap:${u(20)};margin:0;padding-block:0 ${u(16)};list-style:none;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scroll-padding-inline:var(--g);scrollbar-width:thin}`,
  `.k-rail>ol>li{flex:none;box-sizing:border-box;display:flex;flex-direction:column;gap:${u(12)};width:min(${u(400)},78cqi);min-height:${u(320)};margin:0;padding:${u(32)};scroll-snap-align:start;border-radius:var(--k-radius-card,${u(24)});background:var(--k-surface);color:var(--k-ink);box-shadow:0 0 0 1px var(--k-line)}.k-rail>ol>li>*{margin:0}`,
  `.k-rail>ol>li>b{font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:max(32px,${u(56)});letter-spacing:${TRACK};line-height:1;color:var(--k-muted);font-variant-numeric:tabular-nums}.k-rail h3{font-size:max(18px,${u(26)});overflow-wrap:anywhere}`,
  `.k-spot{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,${u(280)}),1fr));gap:${u(20)};margin:0;padding:0;list-style:none}`,
  `.k-spot>*{--k-x:50%;--k-y:0%;position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:start;gap:${u(12)};margin:0;padding:${u(32)};border-radius:var(--k-radius-card,${u(24)});background:var(--k-surface);color:var(--k-ink);box-shadow:0 0 0 1px var(--k-line)}.k-spot>*>*{margin:0}.k-spot>*>.k-btn{margin-top:auto}`,
  `.k-spot>*::before,.k-spot>*::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none}`,
  `.k-spot>*::before{padding:1.5px;background:radial-gradient(${u(340)} circle at var(--k-x) var(--k-y),var(--k-accent),transparent 70%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:.6}`,
  `.k-spot>*::after{background:radial-gradient(${u(380)} circle at var(--k-x) var(--k-y),color-mix(in srgb,var(--k-accent) 11%,transparent),transparent 70%);opacity:.5}.k-spot>.k-on::before,.k-spot>.k-on::after,.k-spot>:focus-within::before,.k-spot>:focus-within::after{opacity:1}`,
  `.k-flip{position:relative;display:grid;perspective:${u(1400)};cursor:pointer;-webkit-tap-highlight-color:transparent}.k-flip>input{position:absolute;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}`,
  `.k-flip-front,.k-flip-back{grid-area:1/1;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:${u(12)};min-height:max(44px,${u(280)});padding:${u(32)};border-radius:var(--k-radius-card,${u(24)});-webkit-backface-visibility:hidden;backface-visibility:hidden}.k-flip-front>*,.k-flip-back>*{display:block}`,
  `.k-flip-front{background:var(--k-surface);color:var(--k-ink);box-shadow:0 0 0 1px var(--k-line)}.k-flip-back{background:var(--k-room);color:var(--k-ground);transform:rotateY(180deg)}.k-flip-front>b,.k-flip-back>b{font-family:var(--k-display,inherit);font-weight:${WEIGHT};font-size:max(22px,${u(34)});letter-spacing:${TRACK};line-height:1.05}`,
  `.k-flip:has(>input:checked)>.k-flip-front{transform:rotateY(-180deg)}.k-flip:has(>input:checked)>.k-flip-back{transform:none}.k-flip:has(>input:focus-visible)>span{outline:3px solid var(--k-accent);outline-offset:4px}`,
  `@media (hover:hover){.k-flip:hover>.k-flip-front{transform:rotateY(-180deg)}.k-flip:hover>.k-flip-back{transform:none}}`,
  `.k-mesh{position:relative;isolation:isolate;overflow:clip;background:var(--k-tint)}`,
  `.k-mesh::before{content:"";position:absolute;inset:-35%;z-index:-1;pointer-events:none;background:radial-gradient(closest-side at 28% 34%,color-mix(in srgb,var(--k-accent) 30%,transparent),transparent),radial-gradient(closest-side at 74% 58%,color-mix(in srgb,var(--k-room-2) 14%,transparent),transparent),radial-gradient(closest-side at 58% 24%,var(--k-surface),transparent)}`,
  `.k-orbit{display:grid;gap:${u(20)}}.k-orbit>ol{display:grid;gap:${u(12)};margin:0;padding:0;list-style:none}.k-orbit-core{order:-1;display:grid;gap:4px}.k-orbit-core>*{margin:0}`,
  `.k-orbit li{display:grid;gap:4px;margin:0;padding:${u(16)} ${u(20)};border-radius:var(--k-radius-card,${u(20)});background:var(--k-surface);color:var(--k-ink);box-shadow:0 0 0 1px var(--k-line)}.k-orbit li>b{font-variant-numeric:tabular-nums}`,
  `@media (min-width:768px){.k-orbit{--k-n:4;position:relative;display:block;width:min(100%,${u(760)});aspect-ratio:1;margin-inline:auto}.k-orbit:has(>ol>li:nth-child(5)){--k-n:5}.k-orbit:has(>ol>li:nth-child(6)){--k-n:6}.k-orbit:has(>ol>li:nth-child(7)){--k-n:7}.k-orbit:has(>ol>li:nth-child(8)){--k-n:8}`,
  `.k-orbit>ol{position:absolute;inset:0;display:block}.k-orbit>ol::before{content:"";position:absolute;inset:14%;border-radius:50%;box-shadow:inset 0 0 0 1px var(--k-line)}`,
  `.k-orbit li{--a:calc(var(--i,0)/var(--k-n)*1turn);position:absolute;left:calc(50% + 36%*sin(var(--a)));top:calc(50% - 36%*cos(var(--a)));translate:-50% -50%;width:${u(180)};box-sizing:border-box;text-align:center}`,
  `.k-orbit li:nth-child(2){--i:1}.k-orbit li:nth-child(3){--i:2}.k-orbit li:nth-child(4){--i:3}.k-orbit li:nth-child(5){--i:4}.k-orbit li:nth-child(6){--i:5}.k-orbit li:nth-child(7){--i:6}.k-orbit li:nth-child(8){--i:7}`,
  `.k-orbit-core{position:absolute;inset:31%;place-content:center;text-align:center;border-radius:50%;background:var(--k-tint);color:var(--k-ink)}}`,
  `${RM}{`,
  `@media (min-width:768px){${VIEW}{.k-rail{view-timeline:--k-rail block;height:calc(100svh + var(--k-n,3)*30svh);overflow-x:clip}.k-rail:has(>ol>li:nth-child(4)){--k-n:4}.k-rail:has(>ol>li:nth-child(5)){--k-n:5}.k-rail:has(>ol>li:nth-child(6)){--k-n:6}.k-rail>ol{position:sticky;top:calc(var(--k-nav-h) + ${u(32)});width:max-content;overflow:visible;animation:k-rail linear both;animation-timeline:--k-rail;animation-range:contain 0% contain 100%}}}`,
  `@keyframes k-rail{to{transform:translateX(min(0px,calc(100cqi - 100%)))}}`,
  `.k-spot>*::before,.k-spot>*::after{transition:opacity 250ms ease}`,
  `.k-flip-front,.k-flip-back{transition:transform 700ms ${E}}`,
  `.k-mesh::before{animation:k-mesh 28s ease-in-out infinite alternate}@keyframes k-mesh{to{transform:translate(7%,-5%) rotate(10deg) scale(1.08)}}`,
  `@media (min-width:768px){.k-orbit>ol{animation:k-spin 140s linear infinite}.k-orbit li{animation:k-spin 140s linear infinite reverse}.k-orbit:hover>ol,.k-orbit:hover li,.k-orbit:focus-within>ol,.k-orbit:focus-within li{animation-play-state:paused}}@keyframes k-spin{to{rotate:1turn}}`,
  `}`,
].join("\n");

/** The faces a page may carry as data (OFL, design-data/fonts/LICENSE.txt): a page that names one gets it, two at most, in the order it names them. */
export const SITE_FONTS = [
  { family: "Inter", file: "inter", name: /\binter\b/i, fb: 'local("Arial"),local("Helvetica")', adj: "size-adjust:107.6%;ascent-override:90.1%;descent-override:22.3%;line-gap-override:0%" },
  { family: "Manrope", file: "manrope", name: /\bmanrope\b/i, fb: 'local("Arial"),local("Helvetica")', adj: "size-adjust:102.8%;ascent-override:104.1%;descent-override:29.2%;line-gap-override:0%" },
  { family: "Fraunces", file: "fraunces", name: /\bfraunces\b/i, fb: 'local("Georgia")', adj: "size-adjust:86.1%;ascent-override:113.8%;descent-override:30.2%;line-gap-override:0%" },
  { family: '"Bodoni Moda"', file: "bodoni-moda", name: /bodoni moda/i, fb: 'local("Georgia")', adj: "size-adjust:104%;ascent-override:108.7%;descent-override:38.5%;line-gap-override:0%" },
] as const;
const bare = (f: (typeof SITE_FONTS)[number]) => f.family.replace(/"/g, "");
const MAX_FACES = 2;
const faceCache = new Map<string, string>();
const face = (f: (typeof SITE_FONTS)[number]) => {
  if (!faceCache.has(f.file)) faceCache.set(f.file, `@font-face{font-family:${f.family};font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${readFileSync(join(process.cwd(), "src/core/engine/design-data/fonts", `${f.file}.woff2`)).toString("base64")}) format("woff2")}`);
  return faceCache.get(f.file)!;
};
/** The family's metric-matched fallback follows its name in the page's stacks, so the swap to the real face moves no layout (premium review 2026-12-02: CLS .058 on a grotesk page). */
// a family the page names but does not ship shows differently per visitor: a built-in of its kind goes first (review 2026-12-03: Playfair on one Mac, Fraunces elsewhere)
const SYSTEM = /^(system-ui|ui-|-apple|BlinkMac|Helvetica|Arial|Georgia|Charter|Didot|Seravek|Bahnschrift|Times|serif|sans-serif|monospace|var\()/i;
export const builtInFirst = (css: string): string => css.replace(/(--k-(?:display|body)\s*:\s*)([^;}]+)/g, (all, k: string, stack: string) => {
  const first = stack.split(",")[0]!.trim().replace(/["']/g, "");
  if (SYSTEM.test(first) || SITE_FONTS.some((f) => bare(f).toLowerCase() === first.toLowerCase())) return all;
  return `${k}${/,\s*serif\s*$/i.test(stack.trim()) ? "Fraunces" : "Manrope"},${stack}`;
});
const withFallbacks = (css: string): string => SITE_FONTS.reduce((c, f) => c.search(f.name) < 0 ? c : c.replace(new RegExp(`("${bare(f)}"|(?<!")\\b${bare(f)}\\b(?!"))(?!\\s*Fallback|\\s*,\\s*"?${bare(f)} Fallback)`, "gi"), (m) => `${m},"${bare(f)} Fallback"`), css);
/** The @font-face rules for the families a page's CSS names; never for a draft (it refreshes as it streams) and never from the model's own CSS. */
export const fontFaces = (css: string): string => SITE_FONTS.map((f) => ({ f, at: css.search(f.name) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).slice(0, MAX_FACES).map((x) => `${face(x.f)}\n@font-face{font-family:"${bare(x.f)} Fallback";src:${x.f.fb};${x.f.adj}}`).join("\n");

/** A draft refreshes as it streams: the kit's motion is switched off so it shows the finished page and does not replay (each element and its children). */
export const SITE_KIT_STILL = [
  ".k-film,.k-film *,.k-open,.k-open *,.k-hero,.k-hero *,.k-rise,.k-rise *,.k-room,.k-room *,.k-band,.k-band *,.k-fill,.k-fill *,.k-block3,.k-block3 *,.k-eyebrow::before{animation:none!important}",
  ".k-fill{background-position:0 0!important}",
  ".k-film-mark img{animation:none!important}",
  ".k-meter *,.k-nav-links a{animation:none!important}",
  ".k-gallery,.k-gallery *,.k-parallax *,.k-reveal,.k-reveal *{animation:none!important}.k-gallery{height:auto!important}.k-gallery>ul{position:static!important;width:auto!important;overflow-x:auto!important}",
  ".k-rail,.k-rail *,.k-spot *,.k-spot>*::before,.k-spot>*::after,.k-flip *,.k-mesh::before,.k-orbit,.k-orbit *,.k-menu .k-nav-links{animation:none!important;transition:none!important}.k-rail{height:auto!important}.k-rail>ol{position:static!important;width:auto!important;overflow-x:auto!important}",
].join("\n");

const KIT_BLOCK = /\/\*k:[\w.-]*\*\/[\s\S]*?\/\*k\*\//g;
const HEAD_STYLE = /(<style>)([\s\S]*?)(<\/style>)/;

/** Pure: every kit block out of the head <style> (a page made before, or one the model forged); body text is never touched. */
export function stripKit(html: string): string {
  return html.replace(HEAD_STYLE, (_, a: string, css: string, z: string) => `${a}${css.replace(KIT_BLOCK, "")}${z}`);
}

const GROUNDS = ["silk", "fog", "cells"];
/** A brand no style card fits still gets one of the moving grounds, by its name (owner 2026-12-03: such sites all fell back to silk). */
export const groundFor = (brand: string) => GROUNDS[[...brand.toLowerCase()].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 11) % GROUNDS.length]!;
/** The ground the brand's style card names, for the runtime to draw (silk when none is named). */
export function withGround(html: string, ground: string | null | undefined): string {
  return ground && ground !== "silk" ? html.replace(/(<div\b[^>]*\bclass=")([^"]*\bk-page\b[^"]*)"/i, `$1$2 k-ground-${ground}"`) : html;
}
const BITS = ["star", "glare", "magnet", "spark", "specular", "glow"];
const PRESS = ["", "k-press-lift", "k-press-arrow", "k-press-fill", ...BITS.map((b) => `k-press-${b}`)];
const hash = (s: string, m: number, seed: number) => [...s.toLowerCase()].reduce((n, c) => (n * m + c.charCodeAt(0)) >>> 0, seed);
/** The brand's button hover, by its name: different businesses move differently, one brand alike on every remake; its ghosts take a second React Bits press, never the first (client 2026-12-04). */
export function withPress(html: string, brand: string): string {
  html = html.replace(/(<div\b[^>]*\bclass="[^"]*\bk-page\b[^"]*")/i, (tag) => tag.replace(/\s*\bk-(?:press|ghost)-[a-z]+\b/g, "")); // picked again at serve, so a site made earlier gets today's presses (client 2026-12-04)
  const pick = PRESS[hash(brand, 31, 7) % PRESS.length]!, rest = BITS.filter((b) => `k-press-${b}` !== pick), ghost = rest[hash(brand, 37, 3) % rest.length]!;
  return html.replace(/(<div\b[^>]*\bclass=")([^"]*\bk-page\b[^"]*)"/i, `$1$2${pick ? ` ${pick}` : ""} k-ghost-${ghost}"`);
}

const EDGES = ["k-edge-arch", "k-edge-dip", "k-edge-tilt", "k-edge-wave"];
/** The brand's section edge, picked at serve like its press, never straight (client 2026-12-05). */
export function withEdge(html: string, brand: string): string {
  const pick = EDGES[hash(brand, 41, 5) % EDGES.length]!;
  return html.replace(/(<div\b[^>]*\bclass=")([^"]*\bk-page\b[^"]*)"/i, (_, a: string, c: string) => `${a}${c.replace(/\s*\bk-edge-[a-z]+\b/g, "")}${pick ? ` ${pick}` : ""}"`);
}

/** Pure: a page already made safe, with a fresh kit as the first rule set of its style (the page's own CSS overrides it); the faces its CSS names join it. */
export function withKit(html: string | null, o: { still?: boolean } = {}): string | null {
  if (!html) return html;
  return stripKit(html).replace(HEAD_STYLE, (_, a: string, raw: string, z: string) => { const css = builtInFirst(raw); return `${a}/*k:v1*/${SITE_KIT}${o.still ? `\n${SITE_KIT_STILL}` : fontFaces(css) ? `\n${fontFaces(css)}` : ""}/*k*/${o.still ? css : withFallbacks(css)}${z}`; });
}

// the second pass over a new page: what independent reviewers marked down most across eight live Studio rounds (2026-12-03)
export const POLISH_ASK = "Revise this page as a senior art director would before the client sees it. Keep its business, words, prices, brand, sections, nav ids, class names and every {{…}} slot; return the whole page. Fix: (1) no half-empty rows: a text block with nothing beside it gets a photograph slot, a pull quote or key figures, or spans the width; (2) after the first screen, at least one full-width photograph band, and a photograph slot in every section about something a visitor could see (up to 8 slots in all); (3) even, tight spacing between sections, no dead bands under a panel's content; (4) k-rise and k-fill only on headings of two short lines or fewer; (5) a dark or coloured panel never leaves half its width empty: add a photograph slot beside its text or centre it; (6) every email, phone number and address is a link (mailto:, tel:); (7) on a phone, rows of figures stack and product photographs are 4:3; (8) a price says exactly what it buys and how often; (9) no invented people: a name, role or quote the brief did not give goes; (10) on a phone every grid of cards or figures is one column, and a name column is never narrower than its longest word. Change nothing else.";

// owner 2026-12-02: lessons taught to the craft, one line each; add a line as one is learned
export const SITE_LESSONS = [
  "Curved corners by default; sharp only when the client asks for them in so many words.",
  "No decoration unrelated to the business; never force a piece in to fill a list or a score.",
  "The page must hold on iPhone Safari: no sideways scroll at 360px, 100svh not 100vh, -webkit-backdrop-filter beside backdrop-filter.",
  "A dark look asked for: put k-dark on the k-page (every flow turns dark) and use one light plane at most.",
].map((l) => `- ${l}`).join("\n");

/** The prompt for a website piece (appended after its parts). */
export const SITE_CRAFT = `Site craft v1: how this website is designed. It must read as made by a good premium studio for this brand, never as a template; the member's brand leads, never Pantara's.
Direction: before the code, decide the subject, the audience and the one thing a visitor will remember, and design for that. Choose the first screen's ground (dark room or light) from the brand and subject; the page has at least one dark plane and one light plane. Vary the composition by subject: no two sites alike.
Colour is one hue. Take the brand's main colour (else one hue from the subject when the brief gives none), read its hue H, and build the page from shades of that hue; no second or third hue. Set these roles in your <style> on .k-page, with H in place: --k-room:oklch(17% .035 H) (the dark ground); --k-room-2:oklch(26% .04 H); --k-ink:oklch(21% .04 H); --k-muted:oklch(45% .04 H); --k-accent:oklch(60% C H) with C .17 or the most that hue holds in sRGB (the brand's own hex when it has one); --k-on-accent:oklch(15% .03 H) or the ground, whichever reaches 4.5:1 on the accent; --k-line:oklch(86% .02 H); --k-tint:oklch(92% .025 H); --k-surface:oklch(96.5% .012 H); --k-ground:oklch(98.5% .006 H). Neutral brands (black, white, grey): C .005 on every role, and the brand colour or the ink is the accent. Yellow and green hues (H 70 to 130): use H-35 for room, room-2, ink and muted so the darks are brown-black, never olive; H for the rest. By role: ground and surface for light sections, tint for a soft panel, room for dark ones, ink for text, muted for captions, line for rules and card edges. The accent is for the main action and one solid plane (k-plane), never for small text on the ground. Contrast: ink on ground 12:1 or more, muted on ground and surface 4.5:1 (lower its lightness if short; dark planes get their own), ground text on room 12:1, on room-2 7:1. A second colour is allowed only as the accent, only when the brand has one, for the main action alone. The brand's own colours always win over these numbers. Cream with terracotta, and black with an acid accent, are banned only as a palette you pick yourself when the brief gives no colours. Pantara's own colours, mark and words appear only when they are the brand's.
Type: set --k-display and --k-body on .k-page from the brand's character, one family for both unless you pair a serif with a sans. Stacks: grotesk "Helvetica Neue",Arial,sans-serif (put Inter first only when the brand names a neo-grotesk); humanist Manrope,Seravek,sans-serif; transitional serif Fraunces,Charter,serif; didone "Bodoni Moda",Didot,serif; rounded ui-rounded,sans-serif; industrial Bahnschrift,sans-serif. Inter, Manrope, Fraunces and "Bodoni Moda" are built in and look the same on every device: name the one you want first, and at most two across the page.
Character tokens on .k-page: --k-display-weight, --k-track, --k-radius (buttons), --k-radius-card, and the eyebrow marker --k-mark-w, --k-mark-h, --k-mark-r, --k-mark-gap. Corners are curved on every site (buttons 999px or at least 14px, cards at least 16u). Set them by character: grotesk 800, -.04em, 999px, 24u; humanist 700, -.025em, 14px, 16u; serif 600, -.015em, 999px, 20u, marker a rule (--k-mark-w:2em;--k-mark-h:1px;--k-mark-r:0); didone 500, -.01em, 999px, 18u, rule; rounded 800, -.02em, 999px, 32u; industrial 700, -.01em, 14px, 16u, uppercase headings allowed only here, marker none (--k-mark-w:0;--k-mark-gap:0). Write 24u as calc(var(--u)*24).
Structure: one scrolling page, every section visible (never pages shown by :target); the nav links to section ids. Set body{margin:0} and wrap everything in one <div class="k-page">. It gives --u (1px of a 1440 design), --g (side margin) and --gap (between sections): write sizes as calc(var(--u)*N), with a floor for small text, max(14px,calc(var(--u)*16)). Headings k-d1 (hero), k-d2, k-d3; k-lead for an intro; one k-eyebrow, a small sentence-case label, above every section's heading; k-muted for captions; k-surface for a card; body 16px or more, lines up to 75 characters. Order: k-nav first, then the hero, then the light sections in <main class="k-flow">; dark or solid planes (k-room, k-plane, k-tint) are direct children of k-page, between flows. Uneven rhythm: k-near pulls a section close, k-far pushes it away. The first screen fits one window. No custom-property registrations, backslash escapes or url() except the logo.
A fixed runtime (you write no script) makes the page live: a molten WebGL ground behind the first screen, smooth scrolling, the first screen rising in, the headings and rooms moving with the scroll, the buttons drawn toward the pointer. At most three things move on a screen at once.
Techniques: use what this business's content calls for and leave out what has no job.
- WebGL ground (k-film): for a brand that sells atmosphere (hospitality, music, fashion, studios, software); not for a dense, practical or document-like site: use k-open.
- Liquid glass: a translucent surface with backdrop-filter:blur(18px) saturate(1.6) and a 1px light rim (border or inset box-shadow), only over the moving ground or a photograph, for the nav or one floating card (two or three when the style layer asks); add @media (prefers-reduced-transparency:reduce){ a solid surface, no backdrop-filter }. CSS only; never over a plain flat section.
- Smooth scroll: always on; nothing to write.
- Pinned story (k-pin): only when there is a real sequence of 3 to 5 steps.
- Fill headings (k-fill): for the one to three statements that carry the weight of the page, not every heading.
- Photos (k-shot), owner 2026-12-03: a business that shows or sells physical things (vehicles, food, rooms, products, places, people at work) MUST use photograph slots: the first screen, plus one per item shown (each car's exterior, its interior), each a specific line. At most 8 slots on the page (12 with k-colours): plan the layout to that count, and a set of cards gets a photo on every card or on none. Never draw a product, map or 3D view in CSS or SVG. Software, finance or legal brands use flat colour panels.
- 3D (k-solids, k-deck): only for block-like products (toys, building, storage, modules) or a real set of three or four products.
The kit: ready-made classes. Their motion is theirs, never restyle it; shape, weight, tracking and colour come from the tokens and roles. Lead with k-film, k-open or the plan's hero. Then ONE main scroll moment mid-page (k-pin, or the plan's gallery, parallax band or reveal) and at most one smaller one (k-room, k-stack or k-fill); never one in every section.
- k-nav: <nav class="k-nav" aria-label="Main"><a class="k-nav-brand" href="#top"><img src="{{logo}}" alt="Name"></a><span class="k-nav-links"><a href="#a">A</a><a href="#b">B</a></span><details class="k-menu"><summary>Menu</summary><span class="k-nav-links"><a href="#a">A</a><a href="#b">B</a></span></details><a class="k-btn" href="#contact"><span class="k-roll"><span>Action</span><span aria-hidden="true">Action</span></span></a></nav> a sticky bar on the room (k-light puts it on the ground); the links show on wide screens and in the k-menu panel on a phone (list them in both); with no logo write the name as text.
- k-film: <header class="k-film"><span class="k-film-mark"><img src="{{logo}}" alt=""></span><h1 class="k-d1 k-rise"><span><span>Line one </span></span><span><span>Line two</span></span></h1><p class="k-lead">…</p><div>buttons</div></header> a dark first screen, left-aligned, the logo on a slab that rises in on the right (k-center centres it); no logo, no k-film-mark span; or a photograph in that slot, <span class="k-film-mark k-photo"><img src="{{photo: what it shows}}" alt="what it shows"></span>.
- k-open: <header class="k-open"><h1 class="k-d1 k-rise"><span><span>Line one </span></span><span><span>Line two</span></span></h1><div><p class="k-lead">…</p><a class="k-btn">…</a></div></header> a light first screen, content centred in the window: the headline across 8 of 12 columns, the lead and action in the last 4.
- k-rise: <h2 class="k-d2 k-rise"><span><span>Line one </span></span><span><span>Line two</span></span></h2> the lines rise out of masks as it scrolls in; keep a space at the end of every line but the last, so the words never join.
- k-fill: <h2 class="k-d2 k-fill">A big statement</h2> its words brighten in turn as it scrolls (on a dark plane add style="--k-fill-on:var(--k-ground)"); plain text only, not with k-rise.
- k-room: <section class="k-room">…</section> a dark plane that opens from an inset card to the window as it scrolls in; k-plane is the solid accent plane (one at most); k-tint a soft panel.
- k-band: <div class="k-band" aria-hidden="true"><p><span>Name</span><span>Name</span>…</p><p>…</p></div> two edge-to-edge rows of names, solid and muted, running opposite ways, inside k-flow; only when the brand has 8 or more real, distinct names (products, places, dishes), never adjectives.
- k-btn: <a class="k-btn" href="#x"><span class="k-roll"><span>Label</span><span aria-hidden="true">Label</span></span></a> a rolling label; add k-ghost for the outlined one.
- k-faq: <details class="k-faq"><summary>Question</summary><div>Answer</div></details> one per question, in a row.
- k-shot: <figure class="k-shot" style="--k-ar:3/2"><img src="{{photo: what the photograph shows, in one specific line}}" alt="what it shows, in a few words"></figure> a photograph slot that Pantara fills with a real photograph in the brand's colours; --k-ar is 3/2, 4/5, 16/9 or 1/1; up to 8 slots, each of something different and concrete (for a coffee brand: the beans, the bag, a cup), never a face in close-up, never text in the picture; the first screen's picture comes first.
- k-mark (one headline word on the accent), k-tier (the plan to pick), k-odo <span class="k-odo">120</span>, k-meter <span class="k-meter"><i style="--k-v:.6"></i></span>: real figures only.
- k-parallax, k-reveal: add to a k-shot: its photo drifts slower than the page (the photo band), or opens from a frame as it scrolls in (one product).
- k-colours (2-3 colours of one product): <div class="k-colours"><input type="radio" name="c1" id="c1a" checked><label for="c1a" style="--c:#1c1c1e">Obsidian</label>…, then a <figure class="k-shot k-colour-shot"><img src="{{photo: the same car in black, front three-quarter}}" alt="…"></figure> per colour, in order</div>.
- k-pin: <section class="k-pin"><p class="k-eyebrow">…</p><h2 class="k-d2">…</h2><div class="k-pin-stage"><ol class="k-pin-steps"><li><b>01</b><h3>Step</h3><p>What happens</p></li>…</ol><div class="k-pin-panel"><span class="k-pin-slide"><img src="{{photo: what step one shows}}" alt="…"><b>Caption</b></span>…</div></div></section> a pinned story of a real sequence of 3 to 5 steps, one slide per step (no photo when nothing to see), lit in turn on scroll; a plain list on a phone.
- k-deck: <ul class="k-deck"><li><h3>Product</h3><p>One line</p></li>…</ul> three or four of the business's products, names of one or two short words, as cards that fan out side by side; more items or anything else is a k-grid of k-surface cards.
- k-stack: <div class="k-stack"><article><h3>Promise</h3><p>…</p></article>…</div> two to five cards that stack and tip as the next slides over.
- k-index: add class k-index to a wrapper of k-row rows (a k-list): the rules draw in and a card in the accent follows the pointer.
- k-wordmark: <p class="k-wordmark" aria-hidden="true" style="--k-chars:7">Ferrow</p> the brand's name across the foot, its letters rising in turn; --k-chars is its letter count, a space in the name counts and is written &nbsp; (Little&nbsp;Lotus).
- k-rail: <section class="k-rail"><div class="k-head">…</div><ol aria-label="Steps"><li><b>01</b><h3>Step</h3><p>…</p></li>…</ol></section> 3 to 6 real steps, stops or dates as cards that slide sideways as the page scrolls down (a swipe row on a phone); it is the main scroll moment, so never with k-pin or a gallery, never for invented steps.
- k-spot: <ul class="k-spot"><li><h3>Plan</h3><p class="k-price">…</p><p>…</p><a class="k-btn">…</a></li>…</ul> 2 to 4 prices, plans or menu sections whose edge lights where the pointer is (a still soft edge on touch); not for plain feature lists.
- k-flip: <label class="k-flip"><input type="checkbox" aria-label="Turn the card"><span class="k-flip-front"><b>Name</b><span>…</span></span><span class="k-flip-back"><b>…</b><span>…</span></span></label> one to three cards with a real back (an offer's terms, a ticket's details, a tier's inclusions), turned by hover, focus or tap; inline text only; never hide a price or contact on the back.
- k-mesh: add to k-open or one light panel: a slow drift of the hue's shades, for light, practical sites in place of the WebGL ground (none is drawn then); one moving ground a page, never on k-film or a dark plane. On a phone the k-menu panel already opens as a circle from its button, links rising in turn.
- k-orbit: <div class="k-orbit"><ol><li><b>08:00</b><span>Gates open</span></li>…</ol><div class="k-orbit-core"><b>Saturday</b><span>…</span></div></div> a real cycle or day of 4 to 8 points on a slowly turning ring that stops under the pointer (a list on a phone); two of the three endless animations, so never with k-mesh; not for steps that go one way (k-rail, k-pin).
- k-solids: <div class="k-solids" style="--k-col:9/13" aria-hidden="true"><span class="k-block3"><i></i><i></i><i></i><i></i><i></i><i></i></span> ×4</div> four floating solids at four depths, ONLY when the business's own mark or product is made of blocks; a child of that room's k-grid with its own columns (the text in 1/8), never over text, never position:absolute.
Layout: build the sections the brief's Page plan names, in its order, each in its layout's classes; anything else sits on k-grid, twelve columns (four on a phone), a child taking columns with style="--k-col:1/6". Hours and address: <dl class="k-dl"><dt>Mon to Fri</dt><dd>7:00 to 17:00</dd>…</dl>.
The rest of the page is yours, in the brand's roles and scale. Do not use <svg> or images beyond the logo and the photograph slots; where no photograph fits, a flat colour panel.
Banned: decoration unrelated to the business; gradient blobs or washes (k-mesh aside); glass on everything; identical card grids with one grey shadow; all-caps tracked eyebrows; outlined or hollow type; "A · B · C" strings; an arrow appended to a label; emoji as icons; one accented word in a headline; numbering that is not a sequence; "Trusted by" walls; a centred logo, headline and two buttons as the first screen unless the brand is playful.
Honest content: no testimonials, reviews, ratings, client logos, awards, user counts or press unless the brief gives them; a detail you had to assume goes in the markdown lines above the page, never on it (no "estimate", "placeholder", "confirm"); no contact in the brief: examples (hello@brand.example, UK 01632 960xxx; the town alone, never a street), never "coming soon"; the only things in braces are the logo placeholder, the photograph slots and any {{kept:N}} token you were given (keep it in place).
Floors: motion on transform, opacity and clip-path only, at most three animations that never stop, no animated blur; text contrast 4.5:1 (3:1 for large type); a visible :focus-visible state; targets 44px; nothing scrolls sideways at 360px wide; html{scroll-padding-top} for the sticky bar; the page under 150 KB.
Lessons learned:
${SITE_LESSONS}
After the page, add one line to the markdown: "A coded version in React or Next can be built in the code workspace (Operator and House)."`;

/** The code workspace's site guide, given in its prompt: the real stack for a site the member asks for as code. */
export const SITE_GUIDE_JS = `# Site guide (read before building a website here)

Build the site as a real front-end app with the stack of a good studio, in /home/user/app, and start it with a preview link. The preview is served on its own public host: with Vite set server.allowedHosts and preview.allowedHosts to true (Next needs nothing), or the link shows "Blocked request".

- Stack: Vite or Next, TypeScript, Motion (the "motion" package) for choreography, Lenis for smooth scroll, OGL or three for a WebGL ground or 3D, @fontsource packages for fonts.
- Look: the member's brand leads (colours, logo, type), never Pantara's. One hue in nine role shades (dark room, ink, muted, accent, line, tint, surface, ground), flat colour with depth from 3D and long soft shadows, no gradient blobs; the display type's weight, tracking and corner radius follow the brand's character; a first screen that fits one window; light and dark planes; no two sites alike.
- Motion: ease cubic-bezier(.16,1,.3,1); headlines rise from line masks, 1.05s, staggered .11s; scroll-linked clip-path between a dark room and a card; buttons roll their label and press to .97.
- Reduced motion: honour prefers-reduced-motion everywhere; every motion has a still, finished form; Lenis is not started and WebGL draws one still frame.
- Cleanup: on unmount call lenis.destroy(), cancel the requestAnimationFrame, dispose WebGL geometry, materials and the renderer, and remove every listener. Start WebGL only while it is on screen and fall back to a still on a slow or software GPU.
- Floors: real content only (no invented testimonials, ratings or logos), contrast 4.5:1, visible focus, 44px targets, no sideways scroll at 360px, semantic HTML, alt text, the page usable with no script.
- Finish: run the build, open the preview, check it at 1440 and 390 wide, then hand over the code.
`;
