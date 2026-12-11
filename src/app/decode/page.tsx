import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import PlateDecoder from "@/components/PlateDecoder";
import { siteConfig, siteStats } from "@/lib/site";

const title = "Indian number plate decoder";
const description =
  "Type any Indian vehicle number to see what it means: the state, the RTO office it was registered at, and the series and number. Works for BH series plates too.";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/decode",
  },
  openGraph: {
    type: "website",
    url: `${siteConfig.url}/decode`,
    siteName: siteConfig.name,
    title: `${title} | RTO.codes`,
    description,
    locale: siteConfig.locale,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RTO.codes preview card" }],
  },
};

const ANATOMY = [
  {
    value: "MH",
    label: "State",
    text: "Two letters for the state or union territory. MH is Maharashtra.",
  },
  {
    value: "12",
    label: "RTO",
    text: "The office or area where the vehicle was registered. MH-12 is Pune.",
  },
  {
    value: "AB",
    label: "Series",
    text: "One to three letters the office issues in order as each block of numbers fills up.",
  },
  {
    value: "1234",
    label: "Number",
    text: "The vehicle's own number within that series, from 0001 to 9999.",
  },
];

const FAQS = [
  {
    question: "How do I find which RTO a vehicle number belongs to?",
    answer:
      "Read the first two parts of the plate. The two letters are the state and the number after them is the office, so MH 12 AB 1234 is MH-12, which is Pune in Maharashtra. The decoder on this page does the lookup for you.",
  },
  {
    question: "What do the letters and last four digits on a number plate mean?",
    answer:
      "They identify the individual vehicle. The letters are a series the office issues in sequence, and the four digits are the vehicle's number within that series. Neither says anything about the owner or the vehicle model.",
  },
  {
    question: "How do I read a BH series number plate?",
    answer:
      "A Bharat series plate is written as year, BH, four digits, then one or two letters, for example 22 BH 1234 AA. The first two digits are the year of first registration. BH plates are not tied to a state or an RTO office.",
  },
  {
    question: "Can a number plate tell me who owns a vehicle?",
    answer:
      "No. The plate only shows where and in what sequence the vehicle was registered. Owner details are held by the transport department and are not part of the number.",
  },
];

function DecoderFallback() {
  return (
    <div aria-hidden>
      <p className="text-sm font-semibold">Vehicle number</p>
      <div className="mt-2 h-[66px] w-full rounded-[18px] border border-slate-300 bg-white dark:border-white/15 dark:bg-white/[0.04]" />
    </div>
  );
}

export default function DecodePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: title,
        url: `${siteConfig.url}/decode`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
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

  const cardClass =
    "rounded-[28px] border border-slate-200/80 bg-white/72 p-7 dark:border-white/10 dark:bg-white/[0.04]";

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] text-slate-900 dark:bg-[linear-gradient(180deg,#020617_0%,#0f172a_100%)] dark:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />

      <div className="mx-auto flex w-full max-w-4xl flex-col px-6 py-12 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-600 dark:text-sky-400">
          Plate decoder
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300">
          Enter a vehicle number to see which state and RTO office it comes from, checked against{" "}
          {siteStats.totalCodes.toLocaleString("en-IN")} registration codes.
        </p>

        <section className="mt-8 rounded-[32px] border border-slate-200/80 bg-white/80 p-6 sm:p-8 dark:border-white/10 dark:bg-white/[0.04]">
          <Suspense fallback={<DecoderFallback />}>
            <PlateDecoder />
          </Suspense>
        </section>

        <section className={`mt-8 ${cardClass}`}>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">How an Indian number plate is built</h2>
          <p className="mt-3 text-[15px] leading-8 text-slate-600 dark:text-slate-300">
            A standard registration number has four parts. Take MH 12 AB 1234:
          </p>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2">
            {ANATOMY.map((part) => (
              <li
                key={part.label}
                className="rounded-[20px] border border-slate-200/80 bg-white/80 p-5 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <p className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold tracking-[0.08em] text-sky-600 dark:text-sky-400">
                    {part.value}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">
                    {part.label}
                  </span>
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{part.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[15px] leading-8 text-slate-600 dark:text-slate-300">
            The first two parts together are the RTO code. Browse them{" "}
            <Link href="/states" className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300">
              by state
            </Link>{" "}
            or{" "}
            <Link href="/places" className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300">
              by city and district
            </Link>
            .
          </p>
        </section>

        <section className={`mt-8 ${cardClass}`}>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">BH series plates</h2>
          <p className="mt-3 text-[15px] leading-8 text-slate-600 dark:text-slate-300">
            Bharat series plates are written differently: the year of first registration, the letters BH, four
            digits, then one or two letters, as in 22 BH 1234 AA. They are issued nationally, so they carry no
            state or RTO code.{" "}
            <Link
              href="/blog/bh-series-number-plate-explained"
              className="font-medium text-sky-700 underline-offset-4 hover:underline dark:text-sky-300"
            >
              More about the BH series
            </Link>
            .
          </p>
        </section>

        <section className={`mt-8 ${cardClass}`}>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">Common questions</h2>
          <dl className="mt-4 grid gap-5">
            {FAQS.map((faq) => (
              <div key={faq.question}>
                <dt className="text-base font-semibold tracking-[-0.01em]">{faq.question}</dt>
                <dd className="mt-1.5 text-[15px] leading-8 text-slate-600 dark:text-slate-300">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
