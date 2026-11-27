import type { Metadata } from "next";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
export const indexable =
  process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true" && Boolean(siteUrl);
const homeDescription =
  "VAREN STUDIO — скандинавская архитектура и дизайн интерьеров. Шесть архитектурных проектов, библиотека материалов и интерактивные 3D-модели.";

export function metadata(
  title: string,
  description: string,
  path: string,
  slug = "fjord-residence",
): Metadata {
  const canonical = siteUrl ? `${siteUrl}${path}` : undefined;
  const image = `/images/${slug}/share.jpg`;
  return {
    title,
    description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title,
      description,
      siteName: "VAREN STUDIO",
      locale: "ru_RU",
      type: "website",
      url: canonical,
      images: siteUrl
        ? [
            {
              url: `${siteUrl}${image}`,
              width: 1200,
              height: 630,
              alt: "Архитектурный проект VAREN STUDIO",
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: siteUrl ? [`${siteUrl}${image}`] : undefined,
    },
  };
}

export const homeMetadata = metadata(
  "VAREN STUDIO — архитектура и дизайн интерьеров",
  homeDescription,
  "/",
);
