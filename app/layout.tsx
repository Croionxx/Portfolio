import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { siteConfig } from "@/lib/site";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: `${siteConfig.profile.name} — Engineering Portfolio`,
  description:
    "Published First Author (Applied Thermal Engineering, Elsevier). Thermal CFD & ML surrogates, EV chassis/FEA, and deterministic embedded control.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    title: `${siteConfig.profile.name} — Engineering Portfolio`,
    description:
      "Published First Author (Applied Thermal Engineering, Elsevier). Thermal CFD & ML surrogates, EV chassis/FEA, and deterministic embedded control.",
    images: [
      {
        url: "/og-preview.png",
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
    images: ["/og-preview.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} dark antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
