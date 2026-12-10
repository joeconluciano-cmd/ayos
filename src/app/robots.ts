import type { MetadataRoute } from "next";

/** The app is behind a login, so ask search engines not to crawl it. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
