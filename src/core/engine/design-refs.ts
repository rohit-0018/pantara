// Style layers (owner 2026-12-03): distilled in our own words from getlayers.ai's public layer pages, no prompt or code copied (design/14-decisions.md ADR-023).

export type Ground = "silk" | "fog" | "cells" | "none";
type Layer = { slug: string; name: string; ground: Ground; card: string };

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
];

const INDEX: { match: RegExp; layers: string[] }[] = [
  { match: /\b(caf[eé]s?|coffee|espresso|roast(er|ery)|bakery|bakeries|bakers?|patisserie|pastry|tea ?room|juice|bistro|restaurants?|eatery|diner|pizzeria|deli|brewery|bar|pub)(?!\w)/i, layers: ["brewns", "vitre"] },
  { match: /\b(law|lawyers?|legal|solicitors?|attorneys?|barristers?|notary|consult(ing|ancy|ants?)|advisory)\b/i, layers: ["calder-venn"] },
  { match: /\b(fintech|finance|financial|bank(ing)?|accountants?|accounting|bookkeeping|tax|wealth|invest(ment|ing)?|insurance|payments?)\b/i, layers: ["kelder", "calder-venn"] },
  { match: /\b(clinics?|dental|dentists?|medical|doctors?|physio(therapy)?|pharmacy|health ?care|therap(y|ists?))\b/i, layers: ["dantora", "vesper"] },
  { match: /\b(spa|wellness|yoga|pilates|meditation|massage|salon|beauty|skin ?care|cosmetics?|retreat|holistic)\b/i, layers: ["vesper", "dantora"] },
  { match: /\b(jewell?ery|jewell?ers?|watches|fashion|apparel|clothing|boutique|atelier|perfume|fragrance|luxury)\b/i, layers: ["lumi-re", "house"] },
  { match: /\b(real estate|realtors?|estate agents?|property|properties|architects?|architecture|interiors?|homes|villas?|hotels?|resort|lodge|guest ?house|apartments?)\b/i, layers: ["house", "lumi-re"] },
  { match: /\b(ai|creative studio|agency|film|video|production|music|gaming|games)\b/i, layers: ["ai-studio", "vesper"] },
  { match: /\b(saas|software|apps?|platform|api|startup|automation|analytics|dashboard|crm|devtools?|cloud|tech)\b/i, layers: ["relay", "kelder", "ai-studio"] },
  { match: /\b(shop|store|market|florist|bookshop|bike|cycle|delivery)\b/i, layers: ["vitre", "brewns"] },
];

function hash(s: string): number {
  let h = 0;
  for (const ch of s.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** The style layer for a business: its kind picks the close fits, its name picks one of them, so two cafés need not look alike. */
export function layerFor(brief: string, seed = brief): { name: string; slug: string; ground: Ground; text: string } | null {
  const fits = INDEX.find((i) => i.match.test(brief))?.layers;
  if (!fits) return null;
  const layer = LAYERS.find((l) => l.slug === fits[hash(seed) % fits.length])!;
  return { name: layer.name, slug: layer.slug, ground: layer.ground, text: `Style layer: ${layer.name} (ground: ${layer.ground}; inspired by getlayers.ai/layer/${layer.slug})\n${layer.card}` };
}

export const LAYER_SLUGS = LAYERS.map((l) => l.slug);
