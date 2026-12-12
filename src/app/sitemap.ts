import type { MetadataRoute } from "next";

import { getActiveGameSlugs } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

const staticPages: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
  { path: "/syarat", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privasi", changeFrequency: "yearly", priority: 0.3 },
  { path: "/kontak", changeFrequency: "monthly", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const lastModified = new Date();
  const games = await getActiveGameSlugs();

  return [
    ...staticPages.map((page) => ({
      url: new URL(page.path, base).toString(),
      lastModified,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...games.map((game) => ({
      url: new URL(
        `/game/${encodeURIComponent(game.slug)}`,
        base,
      ).toString(),
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
