import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";

import { getSiteSettings } from "@/lib/site-settings";

import "./globals.css";

function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    return new URL(raw ?? "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();

  return {
    metadataBase: siteUrl(),
    title: {
      default: `${settings.name} — ${settings.tagline}`,
      template: `%s · ${settings.name}`,
    },
    description: settings.description,
    applicationName: settings.name,
    icons: {
      icon: "/brand/logo.svg",
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: settings.name,
      title: `${settings.name} — ${settings.tagline}`,
      description: settings.description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#050B1A",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const settings = await getSiteSettings();

  const themeStyle = {
    "--primary": settings.primaryColor,
    "--neon": settings.neonColor,
  } as CSSProperties;

  return (
    <html lang="id">
      <head>
        <link
          rel="preload"
          href="/fonts/inter-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/orbitron-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body style={themeStyle}>{children}</body>
    </html>
  );
}
