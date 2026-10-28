// One small drawing per field, for the field's mark (2026-10-28): a thing from the work itself, readable at 18px, drawn in the
// mark's own ink. Fields are data, so an id with no drawing here falls back to its two letters; adding a field never breaks a mark.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** The drawing for a field, on a 24-box; null when the field has none and the letters stand. */
export function fieldIcon(id: string): React.ReactNode | null {
  switch (id) {
    case "PR": // protocol engineering: a block chained to the next
      return <g {...S}><rect x="3.5" y="8" width="7" height="8" rx="1.5" /><rect x="13.5" y="8" width="7" height="8" rx="1.5" /><path d="M10.5 12h3" /></g>;
    case "SC": // security and audit: a shield
      return <g {...S}><path d="M12 3.5l6.5 2.5v5c0 4.2-2.8 7.3-6.5 9.5-3.7-2.2-6.5-5.3-6.5-9.5v-5z" /><path d="M9.2 12l2 2 3.6-4" /></g>;
    case "FE": // front end: a browser window
      return <g {...S}><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M3.5 9.5h17" /><circle cx="6.6" cy="7.2" r="0.4" fill="currentColor" /><circle cx="9.2" cy="7.2" r="0.4" fill="currentColor" /></g>;
    case "TK": // mechanism and tokenomics: a coin
      return <g {...S}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20" /></g>;
    case "IN": // infrastructure: a server stack
      return <g {...S}><rect x="4" y="4.5" width="16" height="6" rx="1.5" /><rect x="4" y="13.5" width="16" height="6" rx="1.5" /><circle cx="7.5" cy="7.5" r="0.5" fill="currentColor" /><circle cx="7.5" cy="16.5" r="0.5" fill="currentColor" /></g>;
    case "LE": // legal: the scales
      return <g {...S}><path d="M12 4.5v15M7.5 19.5h9M5.5 7h13" /><path d="M5.5 7l-2.3 5h4.6zM3.2 12a2.3 2.3 0 004.6 0" /><path d="M18.5 7l-2.3 5h4.6zM16.2 12a2.3 2.3 0 004.6 0" /></g>;
    case "RS": // research and data: a magnifier
      return <g {...S}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /><path d="M8 11.5l1.8-2 1.7 1.5 2-2.5" /></g>;
    case "DS": // design: a pen nib
      return <g {...S}><path d="M12 3.5l5 9.5-5 7.5-5-7.5z" /><path d="M12 10.5v3" /><circle cx="12" cy="13.5" r="1" /></g>;
    case "GR": // growth: the line that climbs
      return <g {...S}><path d="M4 18L10 12l3.5 3.5L20 9" /><path d="M15.5 9H20v4.5" /></g>;
    case "CM": // compliance: the sheet with its tick
      return <g {...S}><path d="M6 3.5h8l4 4v13H6z" /><path d="M14 3.5V8h4" /><path d="M9 14l2 2 4-4.5" /></g>;
    case "CP": // capital: the note
      return <g {...S}><rect x="3" y="7" width="18" height="11" rx="2" /><circle cx="12" cy="12.5" r="2.6" /><path d="M6 12.5h.01M18 12.5h.01" /></g>;
    case "IT": // introductions: two circles brought together
      return <g {...S}><circle cx="8.5" cy="12" r="4.5" /><circle cx="15.5" cy="12" r="4.5" /></g>;
    case "CT": // construction and trades: the brick wall
      return <g {...S}><path d="M3.5 6.5h17v11h-17z" /><path d="M3.5 12h17M9 6.5V12M15 6.5V12M12 12v5.5" /></g>;
    default: return null;
  }
}
