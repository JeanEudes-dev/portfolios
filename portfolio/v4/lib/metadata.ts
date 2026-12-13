import type { Metadata, Viewport } from "next";
import { content, type Lang } from "./content";
import { FR_URL, SITE_URL } from "./site";

export const viewport: Viewport = { themeColor: "#070809", colorScheme: "dark" };

export function buildMetadata(lang: Lang): Metadata {
  const { meta } = content[lang];
  const url = lang === "fr" ? FR_URL : SITE_URL;
  const image = { url: `${SITE_URL}og.jpg`, width: 1200, height: 630, alt: meta.ogAlt };

  return {
    metadataBase: new URL(SITE_URL),
    title: meta.title,
    description: meta.description,
    authors: [{ name: "Jean-Eudes Assogba" }],
    alternates: { canonical: url, languages: { en: SITE_URL, fr: FR_URL, "x-default": SITE_URL } },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url,
      siteName: "Jean-Eudes Assogba",
      type: "profile",
      locale: meta.ogLocale,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: meta.title, description: meta.description, images: [image] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" } },
  };
}
