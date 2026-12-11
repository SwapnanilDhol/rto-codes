import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site";
import { getAllPlaces, getPlaceHref, getPlaceStates, hasPlacePage } from "@/lib/places";

const description =
  "Find the RTO code for any city, town or district in India. An A to Z index of places and the vehicle registration codes that belong to them.";

export const metadata: Metadata = {
  title: "RTO codes by city and district",
  description,
  alternates: {
    canonical: "/places",
  },
  openGraph: {
    type: "website",
    url: `${siteConfig.url}/places`,
    siteName: siteConfig.name,
    title: "RTO codes by city and district | RTO.codes",
    description,
    locale: siteConfig.locale,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RTO.codes preview card" }],
  },
};

export default function PlacesPage() {
  const places = getAllPlaces();

  const groups = new Map<string, typeof places>();
  for (const place of places) {
    const letter = /^[a-z]/i.test(place.name) ? place.name[0].toUpperCase() : "#";
    groups.set(letter, [...(groups.get(letter) ?? []), place]);
  }
  const letters = [...groups.keys()].sort();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "RTO codes by city and district",
    description,
    url: `${siteConfig.url}/places`,
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] text-slate-900 dark:bg-[linear-gradient(180deg,#020617_0%,#0f172a_100%)] dark:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-12 sm:px-8 lg:px-10">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-600 dark:text-sky-400">
            Place directory
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
            RTO codes by city and district
          </h1>
          <p className="mt-5 text-base leading-8 text-slate-600 dark:text-slate-300">
            Look up a place to find its vehicle registration code. {places.length.toLocaleString("en-IN")} cities,
            towns and districts are listed; places with more than one office show every code together.
          </p>
        </div>

        <nav aria-label="Jump to letter" className="mt-8 flex flex-wrap gap-1.5">
          {letters.map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="flex h-9 min-w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/80 px-2 text-sm font-semibold transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40 dark:hover:text-sky-300"
            >
              {letter}
            </a>
          ))}
        </nav>

        {letters.map((letter) => (
          <section key={letter} id={`letter-${letter}`} className="mt-10 scroll-mt-6">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">{letter}</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(groups.get(letter) ?? []).map((place) => {
                const codes = place.entries.map(({ district }) => district.rtoCode);
                const states = getPlaceStates(place);
                return (
                  <li key={place.slug}>
                    <Link
                      href={getPlaceHref(place)}
                      className="flex h-full flex-col rounded-[16px] border border-slate-200/80 bg-white/80 px-4 py-2.5 transition duration-200 hover:border-sky-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-sky-400/40"
                    >
                      <span className="text-sm font-semibold tracking-[-0.01em]">
                        {place.name}
                        {place.alsoKnownAs ? (
                          <span className="font-normal text-slate-500 dark:text-slate-400"> ({place.alsoKnownAs})</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold uppercase tracking-[0.1em] text-sky-600 dark:text-sky-400">
                          {hasPlacePage(place) && codes.length > 3
                            ? `${codes.slice(0, 2).join(", ")} +${codes.length - 2} more`
                            : codes.join(", ")}
                        </span>
                        {" · "}
                        {states.length === 1 ? states[0].name : `${states.length} states`}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
