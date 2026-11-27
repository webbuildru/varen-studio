import type { MetadataRoute } from "next";
import { indexable, siteUrl } from "@/lib/metadata";

export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: siteUrl ? `${siteUrl}/sitemap.xml` : undefined,
    ...(indexable && siteUrl ? { host: siteUrl } : {}),
  };
}
