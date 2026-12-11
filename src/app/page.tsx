import type { Metadata } from "next";
import LookupApp from "@/components/LookupApp";
import { siteConfig, siteStats } from "@/lib/site";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: siteConfig.name,
        url: siteConfig.url,
        description: siteConfig.description,
        inLanguage: siteConfig.locale,
      },
      {
        "@type": "WebApplication",
        name: siteConfig.name,
        url: siteConfig.url,
        applicationCategory: "ReferenceApplication",
        operatingSystem: "Any",
        description: siteConfig.description,
      },
      {
        "@type": "Dataset",
        name: "India RTO registration code directory",
        description: `A browsable directory of ${siteStats.totalCodes} India vehicle registration marks spanning ${siteStats.totalStates} states and union territories.`,
        url: siteConfig.url,
        keywords: siteConfig.keywords.join(", "),
        dateModified: siteConfig.dataUpdated,
        spatialCoverage: {
          "@type": "Country",
          name: "India",
        },
        distribution: [
          {
            "@type": "DataDownload",
            encodingFormat: "application/json",
            contentUrl: `${siteConfig.url}/data/codes.json`,
          },
          {
            "@type": "DataDownload",
            encodingFormat: "text/csv",
            contentUrl: `${siteConfig.url}/data/codes.csv`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <LookupApp />
    </>
  );
}
