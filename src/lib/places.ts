import { indiaStatesWithDistricts, type District, type State } from "@/data/districts";
import { derivePlaceNames, slugifyPlace } from "@/lib/place-names";
import { getCodeUrl, getStateSlug, getStateUrl } from "@/lib/state-content";

export type PlaceEntry = {
  state: State;
  district: District;
};

export type Place = {
  name: string;
  slug: string;
  /** Another name the place is commonly searched by, such as its current official name. */
  alsoKnownAs: string | null;
  entries: PlaceEntry[];
};

// Places the dataset lists under one spelling that people also search for under another.
const ALSO_KNOWN_AS: Record<string, string> = {
  ahmednagar: "Ahilyanagar",
  bangalore: "Bengaluru",
  belgaum: "Belagavi",
  bellary: "Ballari",
  faizabad: "Ayodhya",
  gulbarga: "Kalaburagi",
  gurugram: "Gurgaon",
  hoshangabad: "Narmadapuram",
  hubli: "Hubballi",
  mysore: "Mysuru",
  osmanabad: "Dharashiv",
  pondicherry: "Puducherry",
  prayagraj: "Allahabad",
  shimoga: "Shivamogga",
  trivandrum: "Thiruvananthapuram",
  tumkur: "Tumakuru",
};

// Offices that belong to a city but are named only after their locality, so
// the name alone cannot place them. Curated by hand; keep this list short.
const EXTRA_PLACE_MEMBERS: Record<string, string[]> = {
  Bangalore: ["KA-41", "KA-50", "KA-51", "KA-58", "KA-59", "KA-60", "KA-61"],
  Mumbai: ["MH-47"],
};

function buildPlaces() {
  const bySlug = new Map<string, Place>();

  const add = (name: string, entry: PlaceEntry) => {
    const slug = slugifyPlace(name);
    if (!slug) return;
    let place = bySlug.get(slug);
    if (!place) {
      place = { name, slug, alsoKnownAs: ALSO_KNOWN_AS[slug] ?? null, entries: [] };
      bySlug.set(slug, place);
    }
    if (!place.entries.some((existing) => existing.district.id === entry.district.id)) {
      place.entries.push(entry);
    }
  };

  const extraPlacesByCode = new Map<string, string[]>();
  for (const [placeName, codes] of Object.entries(EXTRA_PLACE_MEMBERS)) {
    for (const code of codes) {
      extraPlacesByCode.set(code, [...(extraPlacesByCode.get(code) ?? []), placeName]);
    }
  }

  for (const state of indiaStatesWithDistricts) {
    for (const district of state.districts) {
      const entry = { state, district };
      for (const name of derivePlaceNames(district.name)) add(name, entry);
      for (const name of extraPlacesByCode.get(district.rtoCode) ?? []) add(name, entry);
    }
  }

  return bySlug;
}

const placesBySlug = buildPlaces();

const allPlaces = [...placesBySlug.values()].sort((a, b) => a.name.localeCompare(b.name));

const aliasToSlug = new Map(
  allPlaces
    .filter((place) => place.alsoKnownAs)
    .map((place) => [slugifyPlace(place.alsoKnownAs as string), place.slug])
);

const placesByCode = new Map<string, Place[]>();
for (const place of allPlaces) {
  for (const { district } of place.entries) {
    placesByCode.set(district.rtoCode, [...(placesByCode.get(district.rtoCode) ?? []), place]);
  }
}

export function getAllPlaces() {
  return allPlaces;
}

/** Places with more than one code. Only these get a page of their own. */
export function getPlacesWithPages() {
  return allPlaces.filter(hasPlacePage);
}

export function hasPlacePage(place: Place) {
  return place.entries.length > 1;
}

export function getPlaceBySlug(slug: string) {
  return placesBySlug.get(slug) ?? null;
}

export function getPlaceUrl(place: Place) {
  return `/places/${place.slug}`;
}

/**
 * Where a place name should lead: its own page when it has several codes,
 * otherwise straight to its single code page.
 */
export function getPlaceHref(place: Place) {
  return hasPlacePage(place) ? getPlaceUrl(place) : getCodeUrl(place.entries[0].district.rtoCode);
}

/**
 * Resolves any /places/<slug> request: a place, an alternate name
 * ("bengaluru"), or a state name ("delhi"). Returns where it should go.
 */
export function resolvePlaceSlug(slug: string): { place: Place } | { redirect: string } | null {
  const place = getPlaceBySlug(slug) ?? getPlaceBySlug(aliasToSlug.get(slug) ?? "");
  if (place) {
    if (!hasPlacePage(place)) return { redirect: getPlaceHref(place) };
    if (place.slug !== slug) return { redirect: getPlaceUrl(place) };
    return { place };
  }

  const state = indiaStatesWithDistricts.find((candidate) => getStateSlug(candidate) === slug);
  return state ? { redirect: getStateUrl(state) } : null;
}

export function getPlacesForCode(rtoCode: string) {
  return placesByCode.get(rtoCode) ?? [];
}

/** Extra names a code should be findable by in search: its places and their other names. */
export function getSearchNamesForCode(rtoCode: string) {
  return getPlacesForCode(rtoCode).flatMap((place) =>
    place.alsoKnownAs ? [place.name, place.alsoKnownAs] : [place.name]
  );
}

export function getPlaceStates(place: Place) {
  const states: State[] = [];
  for (const { state } of place.entries) {
    if (!states.includes(state)) states.push(state);
  }
  return states;
}

/** "MH-01, MH-02 and MH-03" */
export function formatList(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
