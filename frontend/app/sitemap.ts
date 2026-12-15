import type { MetadataRoute } from "next";
import { getRestaurants } from "./data/restaurants";
import { siteUrl } from "./config/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteUrl) {
    console.warn(
      "SITE_URL and Vercel deployment URLs are not set; sitemap URLs were omitted.",
    );
    return [];
  }

  const restaurants = await getRestaurants();
  const paths = [
    { path: "/", priority: 1, changeFrequency: "weekly" as const },
    { path: "/home", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/restaurant", priority: 0.8, changeFrequency: "daily" as const },
    { path: "/offers", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/search", priority: 0.6, changeFrequency: "weekly" as const },
    ...restaurants.map((restaurant) => ({
      path: `/order-now/${restaurant._id}`,
      priority: 0.8,
      changeFrequency: "weekly" as const,
    })),
  ];

  return paths.map(({ path, priority, changeFrequency }) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency,
    priority,
  }));
}
