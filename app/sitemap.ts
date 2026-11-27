import type { MetadataRoute } from "next";
import { navigation } from "@/content/navigation";
import { projects } from "@/content/projects";
import { services } from "@/content/services";
import { journal } from "@/content/journal";
import { siteUrl } from "@/lib/metadata";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return [
    "/",
    "/privacy/",
    "/terms/",
    ...navigation.map(([, path]) => path),
    ...projects.map((item) => `/projects/${item.slug}/`),
    ...services.map((item) => `/services/${item.slug}/`),
    ...journal.map((item) => `/journal/${item.slug}/`),
  ].map((path) => ({ url: `${siteUrl}${path}` }));
}
