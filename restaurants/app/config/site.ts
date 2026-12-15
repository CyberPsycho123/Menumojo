const configuredSiteUrl =
  process.env.SITE_URL?.trim() ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
  process.env.VERCEL_URL?.trim();

function resolveSiteUrl(): URL | undefined {
  if (configuredSiteUrl) {
    return new URL(
      configuredSiteUrl.startsWith("http")
        ? configuredSiteUrl
        : `https://${configuredSiteUrl}`,
    );
  }

  return process.env.NODE_ENV === "development"
    ? new URL("http://localhost:4000")
    : undefined;
}

export const siteUrl = resolveSiteUrl();

export function canonicalUrl(path: string): URL | undefined {
  return siteUrl ? new URL(path, siteUrl) : undefined;
}
