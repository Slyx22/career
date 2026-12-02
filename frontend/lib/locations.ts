// South Africa's nine provinces and their main towns and cities, for the
// job location picker and the province filter on job search.

export const PROVINCES = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
  "Western Cape",
] as const;

export type Province = (typeof PROVINCES)[number];

export const TOWNS: Record<Province, string[]> = {
  "Eastern Cape": [
    "Gqeberha (Port Elizabeth)", "East London", "Mthatha", "Makhanda (Grahamstown)", "Komani (Queenstown)",
    "Kariega (Uitenhage)", "Bhisho", "Qonce (King William's Town)", "Jeffreys Bay", "Graaff-Reinet",
    "Butterworth", "Port Alfred", "Aliwal North", "Cradock",
  ],
  "Free State": [
    "Bloemfontein", "Welkom", "Bethlehem", "Kroonstad", "Sasolburg", "Botshabelo", "Phuthaditjhaba",
    "Parys", "Virginia", "Harrismith", "Thaba Nchu", "Ficksburg",
  ],
  Gauteng: [
    "Johannesburg", "Pretoria", "Sandton", "Midrand", "Centurion", "Soweto", "Randburg", "Roodepoort",
    "Ekurhuleni", "Kempton Park", "Germiston", "Boksburg", "Benoni", "Springs", "Alberton", "Edenvale",
    "Krugersdorp", "Vanderbijlpark", "Vereeniging", "Tembisa", "Soshanguve", "Mabopane", "Rosslyn",
    "Randfontein", "Fourways", "Rosebank",
  ],
  "KwaZulu-Natal": [
    "Durban", "Pietermaritzburg", "Umhlanga", "Richards Bay", "Newcastle", "Ballito", "Pinetown",
    "Ladysmith", "Empangeni", "Kokstad", "Port Shepstone", "Vryheid", "Umlazi", "Westville", "Margate", "Stanger (KwaDukuza)",
  ],
  Limpopo: [
    "Polokwane", "Tzaneen", "Thohoyandou", "Lephalale", "Mokopane", "Bela-Bela", "Phalaborwa",
    "Musina", "Giyani", "Louis Trichardt (Makhado)", "Modimolle", "Burgersfort",
  ],
  Mpumalanga: [
    "Mbombela (Nelspruit)", "eMalahleni (Witbank)", "Middelburg", "Secunda", "Ermelo", "Standerton",
    "White River", "Hazyview", "Barberton", "Lydenburg (Mashishing)", "Piet Retief (eMkhondo)", "KwaMhlanga",
  ],
  "North West": [
    "Rustenburg", "Mahikeng", "Potchefstroom", "Klerksdorp", "Brits", "Vryburg", "Lichtenburg",
    "Hartbeespoort", "Zeerust", "Mogwase", "Christiana",
  ],
  "Northern Cape": [
    "Kimberley", "Upington", "Kuruman", "Springbok", "De Aar", "Kathu", "Postmasburg", "Calvinia", "Colesberg",
  ],
  "Western Cape": [
    "Cape Town", "Stellenbosch", "Paarl", "Bellville", "George", "Somerset West", "Worcester", "Mossel Bay",
    "Knysna", "Hermanus", "Oudtshoorn", "Saldanha", "Malmesbury", "Durbanville", "Khayelitsha", "Mitchells Plain",
    "Claremont", "Century City",
  ],
};

/** "Town, Province", just one of them, or "" when skipped. */
export function formatLocation(town: string, province: string): string {
  return [town.trim(), province.trim()].filter(Boolean).join(", ");
}

/** The province a listed town belongs to, if any. */
export function provinceOf(town: string): Province | null {
  const t = town.trim().toLowerCase();
  if (!t) return null;
  for (const p of PROVINCES) if (TOWNS[p].some((x) => x.toLowerCase() === t)) return p;
  return null;
}

/** What to show for a job's location, including when it was skipped. */
export function placeLabel(location: string | null | undefined): string {
  return location?.trim() || "Location not given";
}

/** Splits a saved "Town, Province" back into its parts. */
export function parseLocation(location: string | null | undefined): { town: string; province: string } {
  const v = (location || "").trim();
  if (!v) return { town: "", province: "" };
  const i = v.lastIndexOf(",");
  const last = (i >= 0 ? v.slice(i + 1) : v).trim();
  if ((PROVINCES as readonly string[]).includes(last)) {
    return { town: i >= 0 ? v.slice(0, i).trim() : "", province: last };
  }
  return { town: v, province: provinceOf(v) ?? "" };
}
