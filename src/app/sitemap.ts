import type { MetadataRoute } from "next";
import { posts } from "@/data/posts";
import { indiaStatesWithDistricts } from "@/data/districts";
import { siteConfig } from "@/lib/site";
import { getPlacesWithPages, getPlaceUrl } from "@/lib/places";
import { getAllCodeRecords, getCodeSlug, getStateSlug } from "@/lib/state-content";

export default function sitemap(): MetadataRoute.Sitemap {
  // Real change dates, not the build time: a sitemap whose every URL claims to
  // have changed on each deploy teaches crawlers to ignore lastmod.
  const dataUpdated = new Date(siteConfig.dataUpdated);
  const latestPost = new Date(
    posts.reduce((latest, post) => (post.date > latest ? post.date : latest), posts[0].date)
  );

  return [
    {
      url: siteConfig.url,
      lastModified: dataUpdated,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/states`,
      lastModified: dataUpdated,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/places`,
      lastModified: dataUpdated,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/decode`,
      lastModified: dataUpdated,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/data`,
      lastModified: dataUpdated,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/blog`,
      lastModified: latestPost,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    ...posts.map((post) => ({
      url: `${siteConfig.url}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...indiaStatesWithDistricts.map((state) => ({
      url: `${siteConfig.url}/states/${getStateSlug(state)}`,
      lastModified: dataUpdated,
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),
    ...getPlacesWithPages().map((place) => ({
      url: `${siteConfig.url}${getPlaceUrl(place)}`,
      lastModified: dataUpdated,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...getAllCodeRecords().map(({ district }) => ({
      url: `${siteConfig.url}/codes/${getCodeSlug(district.rtoCode)}`,
      lastModified: dataUpdated,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
