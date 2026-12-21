import type { Metadata, Viewport } from "next";
import "./style.css";
import "./screens.css";

export const metadata: Metadata = {
  title: "CCloud",
  description: "فیلم‌ها و سریال‌های محبوبت را پیدا کن و با VLC ببین.",
  applicationName: "CCloud",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "CCloud",
    statusBarStyle: "black-translucent",
  },
  icons: { apple: "/icon-180.png", icon: "/icon-192.png" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html dir="rtl" lang="fa">
      <head>
        <link
          rel="preload"
          href="/fonts/Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
