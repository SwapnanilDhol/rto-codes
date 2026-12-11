import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import IndianPlate from "@/components/IndianPlate";
import { siteConfig } from "@/lib/site";
import {
  formatList,
  getPlaceBySlug,
  getPlaceStates,
  getPlaceUrl,
  getPlacesWithPages,
  hasPlacePage,
  resolvePlaceSlug,
  type Place,
} from "@/lib/places";
import { getCodeUrl, getStateUrl } from "@/lib/state-content";

type PlacePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const pillLinkClass =
  "rounded-full border border-slate-200/90 bg-white/80 px-4 py-2 text-sm font-medium transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40 dark:hover:text-sky-300";
const cardClass =
  "rounded-[28px] border border-slate-200/80 bg-white/72 p-7 dark:border-white/10 dark:bg-white/[0.04]";

function getDisplayName(place: Place) {
  return place.alsoKnownAs ? `${place.name} (${place.alsoKnownAs})` : place.name;
}

/** The one-sentence answer, reused for the page lead, metadata and FAQ markup. */
function getSummary(place: Place) {
  const states = getPlaceStates(place);
  const codes = place.entries.map(({ district }) => district.rtoCode);

  if (states.length === 1) {
    return `${place.name} has ${codes.length} RTO codes in ${states[0].name}: ${formatList(codes)}.`;
  }

  const perState = states.map((state) => {
    const stateCodes = place.entries
      .filter((entry) => entry.state === state)
      .map(({ district }) => district.rtoCode);
    return `${state.name} (${formatList(stateCodes)})`;
  });
  return `${codes.length} RTO codes are listed for places named ${place.name}, in ${formatList(perState)}.`;
}

function getPageTitle(place: Place) {
  const codes = place.entries.map(({ district }) => district.rtoCode);
  return codes.length <= 4
    ? `${getDisplayName(place)} RTO codes: ${codes.join(", ")}`
    : `${getDisplayName(place)} RTO codes: all ${codes.length} codes`;
}

export async function generateStaticParams() {
  return getPlacesWithPages().map((place) => ({ slug: place.slug }));
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { slug } = await params;
  const place = getPlaceBySlug(slug);

  if (!place || !hasPlacePage(place)) {
    return { title: "Place not found" };
  }

  const title = getPageTitle(place);
  const description = `${getSummary(place)} See which office each code belongs to.`;
  const path = getPlaceUrl(place);

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "article",
      title: `${title} | RTO.codes`,
      description,
      url: `${siteConfig.url}${path}`,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | RTO.codes`,
      description,
    },
  };
}

export default async function PlacePage({ params }: PlacePageProps) {
  const { slug } = await params;
  const resolved = resolvePlaceSlug(slug);

  if (!resolved) notFound();
  // Single-code places, alternate names and state names lead to an existing page.
  if ("redirect" in resolved) permanentRedirect(resolved.redirect);

  const { place } = resolved;
  const states = getPlaceStates(place);
  const displayName = getDisplayName(place);
  const summary = getSummary(place);
  const first = place.entries[0].district;
  const path = getPlaceUrl(place);

  const faqs = [
    {
      question: `What is the RTO code for ${place.name}?`,
      answer: summary,
    },
    ...(place.alsoKnownAs
      ? [
          {
            question: `Is the RTO code for ${place.alsoKnownAs} the same as ${place.name}?`,
            answer: `Yes. ${place.alsoKnownAs} and ${place.name} are names for the same place, so the codes are the same: ${formatList(
              place.entries.map(({ district }) => district.rtoCode)
            )}.`,
          },
        ]
      : []),
    {
      question: `How do I know which ${place.name} office a vehicle was registered at?`,
      answer: `Read the start of the number plate. The two letters and the number after them form the RTO code, and each code on this page belongs to one office or area.`,
    },
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Places", item: `${siteConfig.url}/places` },
          { "@type": "ListItem", position: 2, name: place.name, item: `${siteConfig.url}${path}` },
        ],
      },
      {
        "@type": "ItemList",
        name: `${place.name} RTO codes`,
        numberOfItems: place.entries.length,
        itemListElement: place.entries.map(({ district }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: `${district.rtoCode} ${district.name.trim()}`,
          url: `${siteConfig.url}${getCodeUrl(district.rtoCode)}`,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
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
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/places" className={pillLinkClass}>
            Places
          </Link>
          <span aria-hidden className="text-slate-400 dark:text-slate-500">
            /
          </span>
          <span aria-current="page" className="px-2 py-2 font-semibold">
            {place.name}
          </span>
        </nav>

        <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_360px]">
          <div className="rounded-[32px] border border-slate-200/80 bg-white/80 p-8 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-600 dark:text-sky-400">
              {states.length === 1 ? states[0].name : `${states.length} states`}
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">{displayName} RTO codes</h1>
            <p className="mt-5 text-base leading-8 text-slate-600 dark:text-slate-300">{summary}</p>
            {states.length > 1 ? (
              <p className="mt-3 text-base leading-8 text-slate-600 dark:text-slate-300">
                These are different places that share a name, so check the state before reading the code.
              </p>
            ) : null}
          </div>

          <div className="rounded-[32px] border border-slate-200/80 bg-white/80 p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <IndianPlate primaryCode={`${first.rtoCode}-PK-1310`} />
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              An example plate using {first.rtoCode}. The first two parts of any plate are its RTO code.
            </p>
          </div>
        </section>

        {states.map((state) => {
          const entries = place.entries.filter((entry) => entry.state === state);
          return (
            <section key={state.code} className={`mt-8 ${cardClass}`}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                  {place.name} codes in {state.name}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/?state=${state.code.toLowerCase()}`} className={pillLinkClass}>
                    View on map
                  </Link>
                  <Link href={getStateUrl(state)} className={pillLinkClass}>
                    All {state.name} codes
                  </Link>
                </div>
              </div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {entries.map(({ district }) => (
                  <li key={district.id}>
                    <Link
                      href={getCodeUrl(district.rtoCode)}
                      className="flex items-baseline gap-3 rounded-[16px] border border-slate-200/80 bg-white/80 px-4 py-3 transition duration-200 hover:border-sky-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-sky-400/40"
                    >
                      <span className="shrink-0 text-sm font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400">
                        {district.rtoCode}
                      </span>
                      <span className="min-w-0 text-sm font-medium">{district.name.trim()}</span>
                      {district.alternateCodes?.length ? (
                        <span className="ml-auto shrink-0 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {district.alternateCodes.join(", ")}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <section className={`mt-8 ${cardClass}`}>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Common questions</h2>
          <dl className="mt-4 grid gap-5">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="text-base font-semibold tracking-[-0.01em]">{faq.question}</dt>
                <dd className="mt-1.5 text-[15px] leading-8 text-slate-600 dark:text-slate-300">{faq.answer}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm leading-7 text-slate-500 dark:text-slate-400">
            Have a full number plate?{" "}
            <Link
              href="/decode"
              className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300"
            >
              Decode it
            </Link>{" "}
            to see the state, office and series it belongs to.
          </p>
        </section>
      </div>
    </main>
  );
}
