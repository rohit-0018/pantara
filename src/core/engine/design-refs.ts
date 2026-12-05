// Style layers (owner 2026-12-03): distilled in our own words from getlayers.ai's public layer pages (the first ten), no prompt or code copied (design/14-decisions.md ADR-023).

export type Ground = "silk" | "fog" | "cells" | "none";
type Layer = { slug: string; name: string; ground: Ground; card: string; ours?: true };

const LAYERS: Layer[] = [
  { slug: "relay", name: "Relay", ground: "silk", card: `- Type: tight modern grotesque, large headings with negative tracking; mono for small labels and numbers.
- Colour: near-black ground, the brand hue as one bright accent on actions, rings and the light line; greys in a short ramp.
- Spacing: 8px grid; dense inside panels, 120px+ between sections.
- Shape: glass panels with 16px corners, a thin bright edge; pill buttons.
- Imagery: the product at work in a tilted glass window (a flow, a dashboard), drawn in CSS; no people stock.
- Motion: one light line runs the page's length; sections settle in from a soft blur, precise, never bouncy.
- Components: hero window, a "day in the product" panel row, a slider-style plan picker.` },
  { slug: "ai-studio", name: "AI Studio", ground: "fog", card: `- Type: wide display sans in caps for statements, light body sans; huge numerals for chapters.
- Colour: deep dark ground lit by the brand hue as a glow; white text; one highlight.
- Spacing: one idea per screen, cinematic pauses, wide margins.
- Shape: soft 20px corners, glowing hairlines, no boxes where space will do.
- Imagery: one luminous hero object (a star, an orb) in the brand light, drifting particles; work shown as a showreel strip.
- Motion: scroll feels like a camera moving forward; fill headings; a pinned chapter story.
- Components: chapter index, showreel cards, a short manifesto block, one bold call to action.` },
  { slug: "house", name: "House", ground: "none", card: `- Type: refined serif statements, short and large; quiet sans for facts.
- Colour: light stone or warm white ground, deep brand hue for text accents; photos carry the colour.
- Spacing: full-bleed photographs alternating with calm text; statement words pinned to the corners of a screen.
- Shape: 12px corners, frosted panels laid over photos.
- Imagery: wide architectural or interior photographs, straight verticals, daylight; a fly-through feel from exterior to interior.
- Motion: a pinned story from outside to inside; stats count up once; the footer is uncovered like a curtain.
- Components: frosted detail panel, stats row, gallery strip, enquiry card.` },
  { slug: "vesper", name: "Vesper", ground: "fog", card: `- Type: soft light serif or rounded display for headings, airy humanist body, generous leading.
- Colour: dark, calm ground; the brand hue as a breathing light with one soft second tint.
- Spacing: slow, airy; single centred sentences between sections.
- Shape: round everything: 24px corners, circular light forms.
- Imagery: one glowing orb of light in the hero; photos soft, low-contrast, close textures.
- Motion: the light breathes slowly; gentle rises; nothing quick; reduced motion gets a still glow.
- Components: offer cards with duration and price, a what-to-expect strip, a booking button that follows the reader.` },
  { slug: "dantora", name: "Dantora", ground: "cells", card: `- Type: clean humanist sans throughout, confident medium-weight headings; numbers clear.
- Colour: white or pale ground tinted by the brand hue, which is the one living colour; dark ink text.
- Spacing: clinical order; even rhythm, roomy cards, nothing crowded.
- Shape: 16px corners, soft shadows; blocks stack and slide up over the previous one.
- Imagery: real people and rooms of the practice in daylight; one flowing ink-in-water motif in the brand colour.
- Motion: a slow flowing ground; a services rail that moves sideways as the page scrolls; stacked blocks.
- Components: services rail, team cards, trust facts (qualifications, years), a clear book-a-visit form.` },
  { slug: "brewns", name: "Brewns", ground: "cells", card: `- Type: warm characterful display (soft serif or chunky rounded) for headings; friendly sans for body; prices tabular.
- Colour: cream ground, the brand hue as the one deep warm colour, ink near-black text.
- Spacing: playful but ordered; product cards in a loose row, menu tight and list-like.
- Shape: round, generous 20-28px corners; a receipt-style menu card.
- Imagery: the product as the hero object in a lit studio, close and appetising; small drawn objects drifting behind.
- Motion: an opening fill (the hero fills with the brand colour), cards that tilt toward the pointer, gentle drift.
- Components: product cards, receipt menu, hours and address card, one order or visit button.` },
  { slug: "vitre", name: "Vitre", ground: "cells", card: `- Type: bold condensed sans for the name, set like split-flap tiles; simple sans body.
- Colour: light ground, the brand hue on tiles and pins, black text; a second neutral for panels.
- Spacing: local and direct; short sections, the address near the top.
- Shape: square-ish tiles with small 6px corners; rounded buttons.
- Imagery: the street, the shopfront, the hands at work; a drawn map with one pin on the place.
- Motion: the name flips in tile by tile once; a delivery or visit line draws across the map.
- Components: name in tiles, map with pin, opening hours, a "come by or order" pair of buttons.` },
  { slug: "calder-venn", name: "Calder Venn", ground: "silk", card: `- Type: classic text serif headings, never shouty; a readable sans body at 17-18px.
- Colour: deep brand hue (navy, oxblood, ink green) as a cloth-like ground for the hero, paper white below.
- Spacing: steady, senior rhythm; a narrow reading column; plenty of air.
- Shape: small 8-12px corners; hairline rules; a monogram seal.
- Imagery: the people of the firm and its work as photographs on a gently curved reel; a letter as a closing motif.
- Motion: the monogram settles into place; the reel turns slowly; the closing letter lands; nothing else moves.
- Components: monogram, case or matter cards, credentials row, a consultation letter-style form.` },
  { slug: "lumi-re", name: "Lumière", ground: "none", card: `- Type: high-contrast fashion serif, large, with fine caps captions; small clean sans.
- Colour: cream atelier ground, the brand hue as a jewel tone, a muted metallic second used only on rules.
- Spacing: editorial, asymmetric; product alone on a screen, captions in tight blocks.
- Shape: arches and circles framing photos; 16px corners elsewhere.
- Imagery: the product as a lit hero object, close detail crops; photos arranged in a ring or arc.
- Motion: the photo ring turns slowly on scroll; soft light on the hero object; quick, crisp hovers.
- Components: collection grid of image, name and price; a story block; an underlined text-link call to action.` },
  { slug: "kelder", name: "Kelder", ground: "silk", card: `- Type: precise grotesque, tabular numerals large and light for figures; mono for small labels.
- Colour: the brand's deep hue as the hero ground, white below; one bright accent for actions.
- Spacing: data-calm; clear grid, figures given room.
- Shape: 12px corners; halftone dot fields as texture; thin drawn lines.
- Imagery: a live-looking dashboard or statement drawn in CSS, tilted slightly; no stock handshakes.
- Motion: the dashboard tilts into place; dots pulse softly; lines draw themselves once.
- Components: figure row (each with its source), feature panels, plan table, a trust and security strip.` },
  // From the owner's style and motion references (2026-12-05), in our own words (design/14-decisions.md ADR-030).
  { slug: "folio", name: "Folio", ground: "none", ours: true, card: `- Type: a text serif (Fraunces or Charter) set large and tight for headlines; a small sans for labels, dates and captions.
- Colour: paper-white ground, ink of the hue near-black; the accent only on the main action and one rule under the masthead.
- Spacing: twelve columns with a narrow reading column and a wide margin for notes; hairline rules between sections; big type, small everything else.
- Shape: 16px card corners, hairline rules, pill buttons; no shadows.
- Imagery: few photographs, cropped tall like a magazine; a pull quote only when the brief gives the words.
- Motion: headlines rise line by line (k-rise); one k-fill statement; nothing else moves.
- Components: a masthead with a dated line, a lead split, a contents-like k-index of services or titles, a letter-style enquiry.` },
  { slug: "slab", name: "Slab", ground: "none", ours: true, card: `- Type: heavy grotesque at 800 for headings, tight; plain sans body; labels in sentence case.
- Colour: a pale tint of the hue as ground, the accent bright on blocks, outlines in the hue's darkest shade.
- Spacing: chunky; blocks sit close with a 2-3px ink border and a hard offset shadow (6px 6px 0 ink), no blur.
- Shape: 16px corners, never sharp; thick borders; the shadow presses flat when a button is pressed.
- Imagery: bold cut photographs of the work or product on flat accent panels; one sticker-like label per section at most.
- Motion: buttons press into their shadow; a k-rail of 3 to 6 real projects, drops or dates; snappy, never floaty.
- Components: a big name block, bordered project or drop cards, a k-flip card for a ticket or a drop, the name across the foot (k-wordmark).` },
  { slug: "plump", name: "Plump", ground: "none", ours: true, card: `- Type: rounded display (ui-rounded or Manrope 800), friendly and big; rounded sans body at 18px.
- Colour: a pastel tint of the hue as ground, the accent candy-bright on actions; ink dark enough for 4.5:1 on every pastel.
- Spacing: roomy; cards float with air around them; short sections.
- Shape: very round, 32-40px corners; puffy cards with an inner highlight (inset 0 2px 0 white at 60%) and a soft long shadow in the hue's dark shade.
- Imagery: bright photographs of the play, the pets or the treats (no close-up faces) in round frames.
- Motion: a slow k-mesh ground of the hue's pastels on the first screen; a k-flip card for a party package or a ticket.
- Components: package cards with what is included and the price, a "how the day goes" k-rail, a booking card, questions parents or owners ask.` },
  { slug: "bento", name: "Bento", ground: "cells", ours: true, card: `- Type: clean grotesque, medium-weight headings, tabular numbers; mono only for small figures.
- Colour: a light ground tinted by the hue (dark version: the room), surface tiles, the accent on one tile and the main action.
- Spacing: a bento grid of tiles in different sizes (2x2, 2x1, 1x1) on k-grid with 12-16px gaps; one feature per tile.
- Shape: 24px tile corners, a 1px line edge, no heavy shadows.
- Imagery: the product's own screens or one figure per tile, drawn as flat CSS panels; no stock people.
- Motion: tiles rise in turn as they enter; k-spot light across the plan cards; nothing loops.
- Components: a bento feature grid, plans as k-spot cards, a k-rail of 3 to 6 real setup steps, a short FAQ.` },
  { slug: "raster", name: "Raster", ground: "none", ours: true, card: `- Type: one neo-grotesque (Inter or "Helvetica Neue") in two weights; big flush-left headings, small body, a strict scale.
- Colour: white ground, ink of the hue near-black; the accent only as one solid plane or the main action.
- Spacing: a visible twelve-column grid; asymmetric and flush-left, large white space; text never centred.
- Shape: 16px corners on photos and cards, thin rules, no shadows.
- Imagery: the built work: straight photographs of buildings, rooms and objects cropped to the grid, captions with place and year.
- Motion: almost none: photos open from a frame (k-reveal) and headlines rise; at most one k-rail of 3 to 6 projects.
- Components: a project index (k-index), project splits with facts (year, place, size), studio facts, a plain contact block.` },
  { slug: "carnival", name: "Carnival", ground: "none", ours: true, card: `- Type: a loud display (didone italic or rounded at 800) very large, with a plain sans; a headline may tilt a few degrees.
- Colour: one hue at full range: the deepest room shade, the bright accent and the pale tint in bands; every band holds 4.5:1.
- Spacing: dense and layered; panels overlap a little; sections are bands of different shades.
- Shape: big 28-40px corners, curved band edges, badges as circles.
- Imagery: photographs of the stalls, dishes and stages; a repeating pattern in two shades of the hue behind one panel only.
- Motion: a k-band of real names (acts, dishes, stalls); a k-orbit of the day's real schedule; k-flip tickets; three moving at most.
- Components: a lineup or menu band, the schedule orbit, ticket flip cards, map and times, one big tickets or visit action.` },
  { slug: "noir", name: "Noir", ground: "fog", ours: true, card: `- Type: a refined serif or a light wide sans for statements; a quiet sans for details.
- Colour: the room shade of the hue as the page ground (k-dark on k-page); warm light from the accent on actions and rules only.
- Spacing: one photograph or sentence per screen; long pauses; wide margins.
- Shape: 16-20px corners, glowing hairlines, pill buttons.
- Imagery: low-light photographs: candle-lit tables, a stage, a room at night; full-bleed bands with captions.
- Motion: the fog ground behind the first screen; photo bands drift (k-parallax); one k-pin of the evening; nothing quick.
- Components: this week's programme, room or menu cards in k-spot light, a reservation card, the address and late hours.` },
  { slug: "hearth", name: "Hearth", ground: "none", ours: true, card: `- Type: a warm text serif (Fraunces) for headings, a humanist sans body; prices and years given room.
- Colour: a parchment tint of the hue as ground, the deep room shade for labels and planes, the accent like stamped ink on actions.
- Spacing: steady, like a printed label; a centred heading only on the label card.
- Shape: 16-20px corners, a double hairline frame on the label card, a soft pressed inner shadow; a round seal with the name and year.
- Imagery: hands at work, tools, raw materials, the bottle or piece on the bench, in warm daylight.
- Motion: the seal settles in; photos open from a frame (k-reveal); a k-rail of the making in 3 to 6 real steps.
- Components: label-style product cards, the making rail, a since-year facts strip, a visit or order card.` },
  { slug: "ledger", name: "Ledger", ground: "none", ours: true, card: `- Type: a precise grotesque with tabular numerals; mono for codes; 16px body, compact headings.
- Colour: white or pale tint ground, ink of the hue, muted for second columns; the accent for the main action and one key figure; a status read by its word, never colour alone.
- Spacing: compact 4-8px inside tables and panels, generous between sections.
- Shape: 12-16px corners on panels, 1px line edges, tables with hairline rows.
- Imagery: the brief's real figures as tables, meters and small CSS bars; no stock photos.
- Motion: meters fill once (k-meter); figures roll (k-odo); k-spot light on the plans; nothing else moves.
- Components: a figure row each with its source, a comparison table, plans as k-spot cards, a security and support strip.` },
  { slug: "hush", name: "Hush", ground: "none", ours: true, card: `- Type: a soft humanist sans (Manrope) at 600-700 for headings, airy body at 18px.
- Colour: a calm surface of the hue's palest shade; raised and pressed surfaces from its lighter and darker shades; ink holds 4.5:1 everywhere.
- Spacing: slow and roomy; few elements per screen.
- Shape: 24-32px corners; soft raised cards and buttons (a light and a dark shadow) that press inward when active; every card and button ALSO has a visible 1px edge or ring of at least 3:1 against its ground, and a clear focus ring; a control is never shown by shadow alone.
- Imagery: close, soft photographs of the treatment room, the product or the home object, in daylight.
- Motion: gentle rises; a press sinks the button; nothing loops.
- Components: treatment or product cards with duration and price, a what-to-expect strip, a calm booking card.` },
  { slug: "prism", name: "Prism", ground: "fog", ours: true, card: `- Type: wide bold grotesque for statements, clean sans body; figures large.
- Colour: the room shade of the hue under a photograph hero or the moving ground; frosted panels tinted by the accent; text on them 4.5:1.
- Spacing: the first screen layered; the sections after it plain and steady.
- Shape: 24px corners, frosted panels with a 1px light rim, pill buttons.
- Imagery: one strong photograph hero (the stage, the crowd's light, the product) behind 2 or 3 frosted panels; blur on 3 elements a screen at most.
- Motion: the fog ground; panels rise in; k-spot light on the ticket or plan cards.
- Components: frosted hero panels (date, place, action), text-heavy sections on solid planes only, a prefers-reduced-transparency fallback to solid surfaces, no gradient blobs.` },
];

const PLAYFUL = new Set(["carnival", "plump", "slab", "prism", "hush"]);

const INDEX: { match: RegExp; layers: string[] }[] = [
  { match: /\b(law|lawyers?|legal|solicitors?|attorneys?|barristers?|notary|consult(ing|ancy|ants?)|advisory|funeral)\b/i, layers: ["calder-venn", "folio"] },
  { match: /\b(fintech|finance|financial|banks?|banking|mortgages?|accountants?|accounting|bookkeeping|tax|wealth|invest(ment|ing)?|insurance|payments?)\b/i, layers: ["kelder", "ledger", "calder-venn"] },
  { match: /\b(clinics?|dental|dentists?|hospitals?|medical|doctors?|physio(therapy)?|pharmacy|health ?care|therap(y|ists?))\b/i, layers: ["dantora", "vesper"] },
  { match: /\b(publish(ers?|ing)|magazines?|journals?|editorial|books?|bookshops?|writers?|authors?)\b/i, layers: ["folio", "raster"] },
  { match: /\b(analytics|dashboards?|b2b|logistics|trading|data|reporting|metrics)\b/i, layers: ["ledger", "bento", "kelder"] },
  { match: /\b(kids?|children|child|toddlers?|nurser(y|ies)|playgroups?|toys?|pets?|dogs?|pupp(y|ies)|cats?|groom(ing|ers?)|vets?|(?<!third[- ]|political |labou?r |green |conservative )part(y|ies)(?![- ]wall)|ice ?cream|sweets|candy)\b/i, layers: ["plump"] },
  { match: /\b(festivals?|street ?food|food ?trucks?|night ?markets?|carnivals?|fairs?|events?(?!-driven)|gigs?)\b/i, layers: ["carnival", "slab", "prism"] },
  { match: /\b(streetwear|sneakers?|skate(boards?)?|zines?|merch|tattoos?|record (shops?|stores?)|vinyl)\b/i, layers: ["slab", "carnival"] },
  { match: /\b(heritage|makers?|handmade|hand-made|crafts?|artisans?|distiller(y|ies)|gin|whiske?y|cider|winer(y|ies)|vineyards?|brewer(y|ies)|leather|letterpress|woodwork(ing)?|joinery|pottery|ceramics?)\b/i, layers: ["hearth", "vitre"] },
  { match: /\b(caf[eé]s?|coffee|espresso|roast(er|ery)|bakery|bakeries|bakers?|patisserie|pastry|tea ?room|juice|bistro|restaurants?|eatery|diner|pizzeria|deli)(?!\w)/i, layers: ["brewns", "vitre"] },
  { match: /\b(bars?|pubs?|cocktails?|speakeas(y|ies)|night ?clubs?|nightlife|clubs?|lounges?|jazz)\b/i, layers: ["noir", "prism", "hearth"] },
  { match: /\b(spa|wellness|yoga|pilates|meditation|massage|salon|beauty|skin ?care|cosmetics?|retreat|holistic)\b/i, layers: ["vesper", "dantora", "hush"] },
  { match: /\b(home ?wares?|candles?|bedding|linens?|sleep)\b/i, layers: ["hush", "hearth"] },
  { match: /\b(jewell?ery|jewell?ers?|watches|fashion|apparel|clothing|boutique|atelier|perfume|fragrance|luxury)\b/i, layers: ["lumi-re", "house"] },
  { match: /\b(architects?|architecture|interiors?|design studios?|furniture)\b/i, layers: ["raster", "house"] },
  { match: /\b(hotels?|resort|lodge|guest ?house|villas?)\b/i, layers: ["house", "lumi-re", "noir"] },
  { match: /\b(real estate|realtors?|estate agents?|property|properties|homes|apartments?)\b/i, layers: ["house", "lumi-re"] },
  { match: /\b(film|cinema|theatre|theater|music|bands?|venues?|concerts?)\b/i, layers: ["noir", "prism", "ai-studio"] },
  { match: /\b(creative studio|agency|branding|video|production|gaming|games)\b/i, layers: ["slab", "ai-studio", "vesper"] },
  { match: /\b(ai|saas|software|apps?|platform|api|startup|automation|crm|devtools?|cloud|tech)\b/i, layers: ["relay", "bento", "prism", "ai-studio"] },
  { match: /\b(shop|store|market|florist|bike|cycle|delivery)\b/i, layers: ["vitre", "brewns"] },
];

function hash(s: string): number {
  let h = 0;
  for (const ch of s.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export const LAYER_SLUGS = LAYERS.map((l) => l.slug);
const CALM_SLUGS = LAYER_SLUGS.filter((s) => !PLAYFUL.has(s));

/** The style layer for a business: its kind picks the close fits (a calm layer when none fits), its name picks one of them, so two cafés need not look alike. */
export function layerFor(brief: string, seed = brief): { name: string; slug: string; ground: Ground; text: string } | null {
  if (!brief.trim()) return null;
  const fits = INDEX.find((i) => i.match.test(brief))?.layers ?? CALM_SLUGS; // an unnamed serious kind must not reach a playful layer (review 2026-12-05)
  const layer = LAYERS.find((l) => l.slug === fits[hash(seed) % fits.length])!;
  return { name: layer.name, slug: layer.slug, ground: layer.ground, text: `Style layer: ${layer.name} (ground: ${layer.ground}${layer.ours ? "" : `; inspired by getlayers.ai/layer/${layer.slug}`})\n${layer.card}` };
}
