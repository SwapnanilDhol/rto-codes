/**
 * Turns an office name from the dataset into the place names people search for.
 *
 * Office names carry office types ("RTO Bhuj", "Sub Regional Transport Office,
 * Haridwar"), zones ("Bangalore West", "Mumbai (Central)") and districts
 * ("Pen (Raigad)", "Hubli, Dharwad District"). Stripping those lets several
 * offices in one city group under that city, and makes both the town and its
 * district findable. Kept free of imports so it can be run on its own.
 */

// Office-type words that lead a name.
const OFFICE_PREFIX =
  /^(?:(?:sub )?regional transport office|transport commissioner office|trans gomti office|rto|dto|arto|srto|rta|pvd)[,\s]+/i;

// Zone or qualifier words that trail a city name: "Salem West", "Warangal Urban".
const ZONE_SUFFIX = /\s+(?:central|east|west|north|south|urban|rural|cantt)$/i;

// Zone words that sit between a city and a locality: "Chennai Suburban South (Tambaram)".
const LEADING_ZONE_WORDS = /^(?:(?:suburban|central|east|west|north|south|&|and)\s+)+/i;
const ONLY_ZONE_WORDS = /^(?:suburban|central|east|west|north|south|&|and|stu|ar|\s)+$/i;

// Parenthetical text that qualifies the office rather than naming a place.
const QUALIFIER = /^(?:central|east|west|north|south|urban|rural|city|arto)$/i;

// Cities whose offices are named "<City> <locality or zone>".
const CITY_PREFIXES = ["Chennai", "Bangalore"];

// Entries that are not places at all.
const NOT_A_PLACE = /nationalised sector/i;

function cleanSegment(value: string): string[] {
  let name = value.trim();
  name = name.replace(OFFICE_PREFIX, "");
  name = name.replace(/\s+for\s+.*$/i, ""); // "Kohima for Government transport vehicles"
  name = name.replace(/\s+zonal office$/i, "");
  name = name.replace(/\s+district$/i, "");
  name = name.replace(/-(?:\d+|I{1,3})$/, ""); // "Pune-1", "Bhubaneswar-II"
  name = name.trim();

  // "Chennai Anna Nagar" is both Chennai and Anna Nagar; "Chennai Central" is just Chennai.
  const cityPrefix = CITY_PREFIXES.find((city) => name.toLowerCase().startsWith(`${city.toLowerCase()} `));
  if (cityPrefix) {
    const rest = name.slice(cityPrefix.length).trim();
    if (ONLY_ZONE_WORDS.test(rest)) return [cityPrefix];
    const locality = rest.replace(LEADING_ZONE_WORDS, "").trim();
    return locality ? [cityPrefix, locality] : [cityPrefix];
  }

  if (/^kanpur (?:nagar|dehat)$/i.test(name)) return ["Kanpur"];

  while (ZONE_SUFFIX.test(name)) {
    name = name.replace(ZONE_SUFFIX, "");
  }

  return [name.trim()];
}

/**
 * Place names for one office name: the main place first, then any others the
 * name mentions (a district in brackets, a second locality after a slash).
 */
export function derivePlaceNames(officeName: string): string[] {
  const raw = officeName.trim();
  if (!raw || NOT_A_PLACE.test(raw)) return [];

  const segments: string[] = [];

  // "Vashi (Navi Mumbai)", "Chennai Suburban South (Tambaram)".
  const bracket = raw.match(/^(.*?)\s*\(([^)]*)\)(.*)$/);
  const outside = bracket ? `${bracket[1]}${bracket[3]}` : raw;
  const inside = bracket ? bracket[2].trim() : "";

  // "Khebar Pass / Civil Lines zonal office", "Hubli, Dharwad District".
  const trailing = outside.match(/\s+(zonal office)$/i)?.[0] ?? "";
  const body = trailing ? outside.slice(0, -trailing.length) : outside;
  const withoutPrefix = body.replace(OFFICE_PREFIX, "");
  for (const part of withoutPrefix.split(/\s+\/\s+|,\s+/)) {
    segments.push(part);
  }

  if (inside && !QUALIFIER.test(inside)) segments.push(inside);

  const names: string[] = [];
  for (const segment of segments) {
    for (const name of cleanSegment(segment)) {
      if (name.length >= 2 && !names.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
        names.push(name);
      }
    }
  }
  return names;
}

export function slugifyPlace(name: string) {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
