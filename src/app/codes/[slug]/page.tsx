import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import IndianPlate from "@/components/IndianPlate";
import { getPostsByState } from "@/data/posts";
import { getPlacesForCode, getPlaceUrl, hasPlacePage } from "@/lib/places";
import { siteConfig } from "@/lib/site";
import {
  findCodeRecord,
  getAllCodeRecords,
  getCodeBySlug,
  getCodeSlug,
  getCodeUrl,
  getStateChipLabel,
  getStateNote,
  getStateUrl,
} from "@/lib/state-content";

type CodePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const pillLinkClass =
  "rounded-full border border-slate-200/90 bg-white/80 px-4 py-2 text-sm font-medium transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40 dark:hover:text-sky-300";
const cardClass =
  "rounded-[28px] border border-slate-200/80 bg-white/72 p-7 dark:border-white/10 dark:bg-white/[0.04]";
const statClass =
  "rounded-[22px] border border-slate-200/80 bg-white/72 p-5 dark:border-white/10 dark:bg-white/[0.03]";
const statLabelClass =
  "text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400";

function getExactRecord(slug: string) {
  const record = getCodeBySlug(slug);
  return record && getCodeSlug(record.district.rtoCode) === slug ? record : null;
}

export async function generateStaticParams() {
  return getAllCodeRecords().map(({ district }) => ({
    slug: getCodeSlug(district.rtoCode),
  }));
}

export async function generateMetadata({ params }: CodePageProps): Promise<Metadata> {
  const { slug } = await params;
  const record = getExactRecord(slug);

  if (!record) {
    return { title: "RTO code not found" };
  }

  const { state, district } = record;
  const officeName = district.name.trim();
  const title = `${district.rtoCode} RTO code: ${officeName}, ${state.name}`;
  const description = `${district.rtoCode} is the vehicle registration code listed for ${officeName} in ${state.name}. See the number plate format, nearby codes, and every other ${state.code} code.`;
  const path = getCodeUrl(district.rtoCode);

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

export default async function CodePage({ params }: CodePageProps) {
  const { slug } = await params;
  const record = getExactRecord(slug);

  if (!record) {
    // Hand-typed variants ("MH12", "MH-12") and alternate marks ("tg-07")
    // resolve to the canonical page instead of a 404.
    const loose = findCodeRecord(slug);
    if (loose) permanentRedirect(getCodeUrl(loose.district.rtoCode));
    notFound();
  }

  const { state, district } = record;
  const officeName = district.name.trim();
  const alternateCodes = district.alternateCodes ?? [];
  const codeLabel = [district.rtoCode, ...alternateCodes].join(" / ");
  const plateLead = district.rtoCode.replace(/-/g, " ");
  const index = state.districts.findIndex((entry) => entry.id === district.id);
  const previous = index > 0 ? state.districts[index - 1] : null;
  const next = index < state.districts.length - 1 ? state.districts[index + 1] : null;
  const note = getStateNote({ code: state.code, name: state.name, entries: state.districts });
  const statePosts = getPostsByState(state.code);
  const path = getCodeUrl(district.rtoCode);

  const places = getPlacesForCode(district.rtoCode);
  const mainPlace = places[0] ?? null;
  // Cities with several offices have a page that lists all of their codes.
  const cityPlaces = places.filter(hasPlacePage);

  const faqs = [
    {
      question: `Which RTO is ${district.rtoCode}?`,
      answer: `${district.rtoCode} is the registration code listed for ${officeName} in ${state.name}.`,
    },
    ...(mainPlace
      ? [
          {
            question: `What is the RTO code for ${mainPlace.name}?`,
            answer: hasPlacePage(mainPlace)
              ? `${district.rtoCode} is one of ${mainPlace.entries.length} RTO codes listed for ${mainPlace.name}; this one is ${officeName}.`
              : `The RTO code for ${mainPlace.name}, ${state.name} is ${district.rtoCode}.`,
          },
        ]
      : []),
    {
      question: `Which state does a ${plateLead} number plate belong to?`,
      answer: `A number plate starting with ${plateLead} belongs to ${state.name}. ${state.code} is the state prefix and ${district.rtoCode.split("-")[1]} points to the ${officeName} registering authority.`,
    },
    ...(alternateCodes.length > 0
      ? [
          {
            question: `Is ${alternateCodes[0]} the same office as ${district.rtoCode}?`,
            answer: `Yes. ${alternateCodes.join(", ")} and ${district.rtoCode} are listed for the same ${officeName} office; both marks can appear on vehicles registered there.`,
          },
        ]
      : []),
  ];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "States", item: `${siteConfig.url}/states` },
          {
            "@type": "ListItem",
            position: 2,
            name: state.name,
            item: `${siteConfig.url}${getStateUrl(state)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: district.rtoCode,
            item: `${siteConfig.url}${path}`,
          },
        ],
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
          <Link href="/states" className={pillLinkClass}>
            States
          </Link>
          <span aria-hidden className="text-slate-400 dark:text-slate-500">
            /
          </span>
          <Link href={getStateUrl(state)} className={pillLinkClass}>
            {state.name}
          </Link>
          <span aria-hidden className="text-slate-400 dark:text-slate-500">
            /
          </span>
          <span aria-current="page" className="px-2 py-2 font-semibold">
            {district.rtoCode}
          </span>
        </nav>

        <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_360px]">
          <div className="rounded-[32px] border border-slate-200/80 bg-white/80 p-8 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-600 dark:text-sky-400">
              {getStateChipLabel(state.code)} registration code
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
              {codeLabel}
              <span className="mt-2 block text-2xl font-medium tracking-[-0.03em] text-slate-600 sm:text-3xl dark:text-slate-300">
                {officeName}, {state.name}
              </span>
            </h1>
            <p className="mt-5 text-base leading-8 text-slate-600 dark:text-slate-300">
              {district.rtoCode} is the vehicle registration code listed for {officeName} in {state.name}. A vehicle
              registered at this office carries a number plate that starts with {plateLead}
              {alternateCodes.length > 0 ? ` (or ${alternateCodes.map((code) => code.replace(/-/g, " ")).join(", ")})` : ""}.
            </p>

            <dl className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className={statClass}>
                <dt className={statLabelClass}>Code</dt>
                <dd className="mt-2 text-2xl font-semibold tracking-[-0.03em]">{district.rtoCode}</dd>
              </div>
              <div className={statClass}>
                <dt className={statLabelClass}>Office / region</dt>
                <dd className="mt-2 text-lg font-semibold leading-7 tracking-[-0.02em]">{officeName}</dd>
              </div>
              <div className={statClass}>
                <dt className={statLabelClass}>State</dt>
                <dd className="mt-2 text-lg font-semibold leading-7 tracking-[-0.02em]">
                  <Link href={getStateUrl(state)} className="transition hover:text-sky-600 dark:hover:text-sky-300">
                    {state.name}
                  </Link>
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[32px] border border-slate-200/80 bg-white/80 p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <IndianPlate
              primaryCode={`${district.rtoCode}-PK-1310`}
              alternateCode={alternateCodes[0] ? `${alternateCodes[0]}-PK-1310` : undefined}
            />
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              An example plate from this office. Only the first two parts, {plateLead}, identify where the vehicle was
              registered; the letters and digits after them are the individual series.
            </p>
            <Link
              href={`/decode?plate=${district.rtoCode.replace(/-/g, "")}PK1310`}
              className="mt-3 inline-flex text-sm font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300"
            >
              Decode a full number plate
            </Link>
          </div>
        </section>

        {cityPlaces.length > 0 ? (
          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Part of</span>
            {cityPlaces.map((place) => (
              <Link key={place.slug} href={getPlaceUrl(place)} className={pillLinkClass}>
                All {place.entries.length} {place.name} codes
              </Link>
            ))}
          </div>
        ) : null}

        {previous || next ? (
          <nav aria-label="Neighbouring codes" className="mt-6 grid gap-4 sm:grid-cols-2">
            {previous ? (
              <Link
                href={getCodeUrl(previous.rtoCode)}
                className="rounded-[22px] border border-slate-200/80 bg-white/72 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40"
              >
                <p className={statLabelClass}>Previous code</p>
                <p className="mt-2 text-base font-semibold tracking-[-0.02em]">
                  {previous.rtoCode} · {previous.name.trim()}
                </p>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next ? (
              <Link
                href={getCodeUrl(next.rtoCode)}
                className="rounded-[22px] border border-slate-200/80 bg-white/72 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-sky-300 sm:text-right dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-sky-400/40"
              >
                <p className={statLabelClass}>Next code</p>
                <p className="mt-2 text-base font-semibold tracking-[-0.02em]">
                  {next.rtoCode} · {next.name.trim()}
                </p>
              </Link>
            ) : null}
          </nav>
        ) : null}

        {note ? (
          <section className="mt-6 rounded-[28px] border border-amber-300 bg-amber-50 p-7 dark:border-amber-400/20 dark:bg-amber-400/8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-700 dark:text-amber-300/80">
              {state.name}: {note.eyebrow}
            </p>
            <p className="mt-3 text-[15px] leading-8 text-amber-950/85 dark:text-amber-50/88">{note.text}</p>
          </section>
        ) : null}

        <section className={`mt-8 ${cardClass}`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">
              All {state.districts.length} codes in {state.name}
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link href={`/?state=${state.code.toLowerCase()}`} className={pillLinkClass}>
                View on map
              </Link>
              <Link href={getStateUrl(state)} className={pillLinkClass}>
                Open {state.name} page
              </Link>
            </div>
          </div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {state.districts.map((entry) => {
              const isCurrent = entry.id === district.id;
              return (
                <li key={entry.id}>
                  <Link
                    href={getCodeUrl(entry.rtoCode)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex items-baseline gap-3 rounded-[16px] border px-4 py-2.5 transition duration-200 ${
                      isCurrent
                        ? "border-sky-400 bg-sky-50 dark:border-sky-400/50 dark:bg-sky-400/10"
                        : "border-slate-200/80 bg-white/80 hover:border-sky-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-sky-400/40"
                    }`}
                  >
                    <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.16em] text-sky-600 dark:text-sky-400">
                      {entry.rtoCode}
                    </span>
                    <span className="min-w-0 truncate text-sm font-medium">{entry.name.trim()}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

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
            Spotted a wrong office name or a missing code?{" "}
            <a
              href="https://forms.gle/2kz7DHf2uMvrm6H59"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300"
            >
              Report an issue
            </a>
            .
          </p>
        </section>

        {statePosts.length > 0 ? (
          <section className={`mt-8 ${cardClass}`}>
            <h2 className="text-xl font-semibold tracking-[-0.03em]">Guides for {state.name}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {statePosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="rounded-[18px] border border-slate-200/80 bg-white/80 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-sky-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-sky-400/40"
                >
                  <p className={statLabelClass}>{post.eyebrow}</p>
                  <p className="mt-1 text-sm font-semibold tracking-[-0.02em]">{post.title}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
