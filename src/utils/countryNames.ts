import type { SupportedLocale } from "../i18n";

export const NUMERIC_TO_ALPHA2: Record<string, string> = {
  "004": "AF", "008": "AL", "012": "DZ", "024": "AO", "032": "AR",
  "036": "AU", "040": "AT", "050": "BD", "056": "BE", "068": "BO",
  "076": "BR", "100": "BG", "116": "KH", "120": "CM", "124": "CA",
  "140": "CF", "144": "LK", "148": "TD", "152": "CL", "156": "CN",
  "170": "CO", "178": "CG", "180": "CD", "188": "CR", "191": "HR",
  "192": "CU", "203": "CZ", "208": "DK", "214": "DO", "218": "EC",
  "818": "EG", "222": "SV", "231": "ET", "246": "FI", "250": "FR",
  "266": "GA", "276": "DE", "288": "GH", "300": "GR", "320": "GT",
  "324": "GN", "328": "GY", "332": "HT", "340": "HN", "348": "HU",
  "352": "IS", "356": "IN", "360": "ID", "364": "IR", "368": "IQ",
  "372": "IE", "376": "IL", "380": "IT", "384": "CI", "388": "JM",
  "392": "JP", "400": "JO", "398": "KZ", "404": "KE", "408": "KP",
  "410": "KR", "414": "KW", "418": "LA", "422": "LB", "430": "LR",
  "434": "LY", "450": "MG", "454": "MW", "458": "MY", "466": "ML",
  "478": "MR", "484": "MX", "496": "MN", "504": "MA", "508": "MZ",
  "104": "MM", "516": "NA", "524": "NP", "528": "NL", "554": "NZ",
  "558": "NI", "562": "NE", "566": "NG", "578": "NO", "512": "OM",
  "586": "PK", "591": "PA", "598": "PG", "600": "PY", "604": "PE",
  "608": "PH", "616": "PL", "620": "PT", "630": "PR", "634": "QA",
  "642": "RO", "643": "RU", "646": "RW", "682": "SA", "686": "SN",
  "688": "RS", "694": "SL", "702": "SG", "703": "SK", "705": "SI",
  "706": "SO", "710": "ZA", "728": "SS", "724": "ES", "729": "SD",
  "740": "SR", "752": "SE", "756": "CH", "760": "SY", "158": "TW",
  "762": "TJ", "834": "TZ", "764": "TH", "768": "TG", "780": "TT",
  "788": "TN", "792": "TR", "795": "TM", "800": "UG", "804": "UA",
  "784": "AE", "826": "GB", "840": "US", "858": "UY", "860": "UZ",
  "862": "VE", "704": "VN", "887": "YE", "894": "ZM", "716": "ZW",
  "051": "AM", "031": "AZ", "112": "BY", "070": "BA", "072": "BW",
  "096": "BN", "854": "BF", "108": "BI", "262": "DJ", "226": "GQ",
  "232": "ER", "748": "SZ", "233": "EE", "242": "FJ", "270": "GM",
  "268": "GE", "304": "GL", "624": "GW", "426": "LS", "440": "LT",
  "442": "LU", "807": "MK", "498": "MD", "499": "ME", "540": "NC",
  "275": "PS", "090": "SB", "732": "EH", "548": "VU", "626": "TL",
  "010": "AQ", "238": "FK", "260": "TF",
};

// Ajustes pontuais para deixar os nomes mais curtos e naturais na UI
const CUSTOM_NAME_OVERRIDES: Record<
  SupportedLocale,
  Record<string, string>
> = {
  pt: {
    US: "Estados Unidos",
    GB: "Reino Unido",
    AE: "Emirados Árabes",
    CF: "Rep. Centro-Africana",
    CD: "RD Congo",
    CG: "Congo",
    DO: "Rep. Dominicana",
    BA: "Bósnia e Herzegovina",
    EH: "Saara Ocidental",
  },
  en: {
    US: "United States",
    GB: "United Kingdom",
    AE: "UAE",
    CF: "Central African Rep.",
    CD: "DR Congo",
    BA: "Bosnia & Herzegovina",
  },
};

const displayNamesCache: Partial<
  Record<SupportedLocale, Intl.DisplayNames>
> = {};

function getDisplayNames(locale: SupportedLocale): Intl.DisplayNames | null {
  if (typeof Intl === "undefined" || !Intl.DisplayNames) return null;
  if (!displayNamesCache[locale]) {
    displayNamesCache[locale] = new Intl.DisplayNames(
      [locale === "pt" ? "pt-BR" : "en-US"],
      { type: "region" },
    );
  }
  return displayNamesCache[locale] ?? null;
}

export function getLocalizedCountryName(
  numericIsoId: string,
  fallbackName: string,
  locale: SupportedLocale,
): string {
  const padded = numericIsoId.padStart(3, "0");
  const alpha2 = NUMERIC_TO_ALPHA2[padded];
  if (!alpha2) return fallbackName;

  const override = CUSTOM_NAME_OVERRIDES[locale]?.[alpha2];
  if (override) return override;

  const formatter = getDisplayNames(locale);
  return formatter?.of(alpha2) ?? fallbackName;
}

export function getShortLocalizedLabel(
  numericIsoId: string,
  fallbackName: string,
  locale: SupportedLocale,
): string {
  const full = getLocalizedCountryName(numericIsoId, fallbackName, locale);
  if (full.length <= 14) return full;
  return `${full.slice(0, 12)}.`;
}