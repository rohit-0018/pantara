// The countries a member can say they are based in (Settings · Preferences, fix 2026-10-23): picked from a list, not typed, so "UK",
// "U.K." and "Britain" are one country and the contract law it suggests is never a guess. ISO 3166-1 codes, named by the runtime.
const CODES = "AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR IO VG BN BG BF BI KH CM CA CV KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF KP MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VA VE VN WF EH YE ZM ZW".split(" ");

let named: string[] | null = null;
/** Every country's English name, A to Z. */
export function countryNames(): string[] {
  if (named) return named;
  let dn: Intl.DisplayNames | null = null;
  try { dn = new Intl.DisplayNames(["en-GB"], { type: "region" }); } catch { /* a runtime without region names keeps the codes */ }
  return (named = [...new Set(CODES.map((c) => dn?.of(c) ?? c))].sort((a, z) => a.localeCompare(z, "en-GB")));
}
