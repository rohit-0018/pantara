// The markets geo.ts can place, as tiles on a rough geographic grid (the prototype's Cartogram, legacy/src/components/Cartogram.tsx):
// equal tiles, so a small market reads as loud as a big one, placed so the continents still read. A language named as a market
// ("Portuguese") has no tile; it is listed beside the map instead.
export const MAP_COLS = 16;
export const MAP_ROWS = 8;

/** Market name (geo.ts's first alias) → its two-letter code and [column, row]. */
export const MAP: Record<string, { code: string; at: [number, number] }> = {
  Canada: { code: "CA", at: [2, 0] }, Norway: { code: "NO", at: [8, 0] }, Sweden: { code: "SE", at: [9, 0] }, Finland: { code: "FI", at: [10, 0] },
  US: { code: "US", at: [2, 1] }, Ireland: { code: "IE", at: [6, 1] }, UK: { code: "GB", at: [7, 1] }, Netherlands: { code: "NL", at: [8, 1] }, Denmark: { code: "DK", at: [9, 1] }, Poland: { code: "PL", at: [10, 1] }, Ukraine: { code: "UA", at: [11, 1] },
  Mexico: { code: "MX", at: [2, 2] }, France: { code: "FR", at: [7, 2] }, Belgium: { code: "BE", at: [8, 2] }, Germany: { code: "DE", at: [9, 2] }, Czechia: { code: "CZ", at: [10, 2] }, Romania: { code: "RO", at: [11, 2] },
  China: { code: "CN", at: [13, 2] }, Korea: { code: "KR", at: [14, 2] }, Japan: { code: "JP", at: [15, 2] },
  Colombia: { code: "CO", at: [3, 3] }, Portugal: { code: "PT", at: [6, 3] }, Spain: { code: "ES", at: [7, 3] }, Switzerland: { code: "CH", at: [8, 3] }, Austria: { code: "AT", at: [9, 3] }, Hungary: { code: "HU", at: [10, 3] }, Turkey: { code: "TR", at: [11, 3] },
  "Hong Kong": { code: "HK", at: [13, 3] }, Taiwan: { code: "TW", at: [14, 3] },
  Brazil: { code: "BR", at: [4, 4] }, Italy: { code: "IT", at: [8, 4] }, Greece: { code: "GR", at: [10, 4] }, Israel: { code: "IL", at: [11, 4] }, "Saudi Arabia": { code: "SA", at: [12, 4] }, UAE: { code: "AE", at: [13, 4] },
  Chile: { code: "CL", at: [3, 5] }, Argentina: { code: "AR", at: [4, 5] }, Nigeria: { code: "NG", at: [8, 5] }, Kenya: { code: "KE", at: [11, 5] }, India: { code: "IN", at: [12, 5] }, Thailand: { code: "TH", at: [13, 5] }, Vietnam: { code: "VN", at: [14, 5] }, Philippines: { code: "PH", at: [15, 5] },
  "South Africa": { code: "ZA", at: [9, 6] }, Malaysia: { code: "MY", at: [13, 6] }, Singapore: { code: "SG", at: [14, 6] }, Indonesia: { code: "ID", at: [15, 6] },
  Australia: { code: "AU", at: [14, 7] }, "New Zealand": { code: "NZ", at: [15, 7] },
};
