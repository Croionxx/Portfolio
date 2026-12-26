import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { siteConfig } from "@/lib/site";
import "./globals.css";

const archivo = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-archivo",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

const canonicalUrl = `${siteConfig.siteUrl.replace(/\/+$/, "")}/`;
const ogImageUrl = `${canonicalUrl}og-preview.png`;

export const metadata: Metadata = {
  metadataBase: new URL(canonicalUrl),
  title: `${siteConfig.profile.name} — Engineering Portfolio`,
  description:
    "Published First Author (Applied Thermal Engineering, Elsevier). Thermal CFD & ML surrogates, EV chassis/FEA, and deterministic embedded control.",
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    type: "website",
    url: canonicalUrl,
    title: `${siteConfig.profile.name} — Engineering Portfolio`,
    description:
      "Published First Author (Applied Thermal Engineering, Elsevier). Thermal CFD & ML surrogates, EV chassis/FEA, and deterministic embedded control.",
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: "Puneeth D. Shetty — Thermal CFD, EV Structures, and Embedded Control",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.profile.name} — Engineering Portfolio`,
    description:
      "Published First Author (Applied Thermal Engineering, Elsevier). Thermal CFD & ML surrogates, EV chassis/FEA, and deterministic embedded control.",
    images: [ogImageUrl],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${jetBrainsMono.variable} antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#work" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-surface focus:p-3">Go to projects</a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "Person", name: siteConfig.profile.name,
          url: siteConfig.siteUrl, sameAs: [siteConfig.githubUrl, siteConfig.linkedinUrl],
          alumniOf: ["National Institute of Technology Calicut", "Indian Institute of Technology Madras"],
        }) }} />
      </body>
    </html>
  );
}
