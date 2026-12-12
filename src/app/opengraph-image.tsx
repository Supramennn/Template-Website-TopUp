import { ImageResponse } from "next/og";

import { getSiteSettings } from "@/lib/site-settings";

export const alt = "Top up game cepat, aman, dan otomatis";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const settings = await getSiteSettings();
  const initial = settings.name.trim().charAt(0).toUpperCase() || "N";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background:
            "radial-gradient(circle at 85% 10%, #122046 0%, #050B1A 58%)",
          color: "#E6F0FF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 80,
              height: 80,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 22,
              background: settings.primaryColor,
              color: "#050B1A",
              fontSize: 44,
              fontWeight: 800,
            }}
          >
            {initial}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 700 }}>
              {settings.name}
            </div>
            <div style={{ fontSize: 20, color: "#8FA3C7" }}>
              Top up game & voucher digital
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.12,
              maxWidth: 920,
            }}
          >
            {settings.tagline}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontSize: 26,
              color: "#8FA3C7",
              maxWidth: 900,
            }}
          >
            {settings.description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 24,
            color: settings.neonColor,
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              background: settings.neonColor,
            }}
          />
          Proses otomatis · QRIS, VA, dan e-wallet
        </div>
      </div>
    ),
    size,
  );
}
