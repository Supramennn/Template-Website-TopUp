import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getSiteSettings } from "@/lib/site-settings";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const settings = await getSiteSettings();

  return (
    <>
      <a
        href="#konten"
        className="sr-only z-50 rounded-[var(--radius-control)] bg-primary px-4 py-2 text-[var(--primary-contrast)] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>
      <SiteHeader settings={settings} />
      <main id="konten">{children}</main>
      <SiteFooter settings={settings} />
    </>
  );
}
