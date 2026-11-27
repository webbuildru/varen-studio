import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/golos-text/wght.css";
import { Header } from "@/components/navigation";
import { Footer } from "@/components/editorial";
import { homeMetadata, indexable, siteUrl } from "@/lib/metadata";
import "./styles.css";

export const metadata: Metadata = {
  ...homeMetadata,
  title: {
    default: "VAREN STUDIO — архитектура и дизайн интерьеров",
    template: "%s | VAREN STUDIO",
  },
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  robots: { index: indexable, follow: indexable },
  referrer: "strict-origin-when-cross-origin",
  other: { "page-type": "service", "site-kind": "other" },
};
export const viewport: Viewport = { themeColor: "#151513" };

export default function Layout({ children }: { children: React.ReactNode }) {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "VAREN STUDIO",
    description: "Скандинавская архитектура и дизайн интерьеров",
    ...(siteUrl ? { url: siteUrl, logo: `${siteUrl}/icon.svg` } : {}),
  };
  return (
    <html lang="ru" data-type="service">
      <body>
        <a className="skip-link" href="#main">
          Перейти к содержимому
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organization).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
