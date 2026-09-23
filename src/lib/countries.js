// countries.js — maps the map's numeric ISO ids to names + flag emoji.
import isoCountries from "i18n-iso-countries";
import enLocale from "i18n-iso-countries/langs/en.json";
import { countries as countryDb, continents as continentNames } from "countries-list";

isoCountries.registerLocale(enLocale);

export const CONTINENTS = continentNames; // { AF: "Africa", ... }

function continentOf(alpha2) {
  const code = alpha2 && countryDb[alpha2]?.continent;
  return code || null; // "AF" | "AS" | ... | null
}

// Turn an ISO alpha-2 code ("IN") into its flag emoji (🇮🇳).
export function flagEmoji(alpha2) {
  if (!alpha2 || alpha2.length !== 2) return "🏳️";
  return alpha2
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

// Given a topojson geometry (numeric id + properties.name), return display meta.
export function countryMeta(id, fallbackName) {
  const numeric = String(id).padStart(3, "0");
  const alpha2 = isoCountries.numericToAlpha2(numeric) || null;
  const name =
    (alpha2 && isoCountries.getName(alpha2, "en")) || fallbackName || "Unknown";
  const continent = continentOf(alpha2);
  return {
    id: numeric,
    alpha2,
    name,
    flag: flagEmoji(alpha2),
    continent, // continent code or null
    continentName: continent ? CONTINENTS[continent] : "Other",
  };
}
