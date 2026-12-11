import type { Metadata } from "next";
import BlogIndex from "@/components/BlogIndex";
import { posts } from "@/data/posts";
import { siteConfig } from "@/lib/site";

const description =
  "Guides to Indian number plates and RTO rules: HSRP, BH series, registration formats, vehicle transfer, and state-specific code changes.";

export const metadata: Metadata = {
  title: "Blog",
  description,
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    type: "website",
    url: `${siteConfig.url}/blog`,
    siteName: siteConfig.name,
    title: "Blog | RTO.codes",
    description,
    locale: siteConfig.locale,
    // A page that sets its own openGraph does not inherit the root image file.
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "RTO.codes preview card" }],
  },
};

export default function BlogPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "RTO.codes blog",
    description,
    url: `${siteConfig.url}/blog`,
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `${siteConfig.url}/blog/${post.slug}`,
      datePublished: post.date,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <BlogIndex />
    </>
  );
}
