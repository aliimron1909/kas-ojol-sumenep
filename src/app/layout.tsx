import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppLock from "../components/AppLock";
import RegisterSW from "../components/RegisterSW";
import { LOCK_INIT_SCRIPT } from "../lib/app-lock";
import { THEME_INIT_SCRIPT } from "../lib/theme";

export const metadata: Metadata = {
  title: "Kas Ojol Sumenep",
  description: "Pencatatan kas iuran bulanan komunitas ojol Sumenep.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "Kas Ojol", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e7f5ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1a15" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LOCK_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <RegisterSW />
        <AppLock />
      </body>
    </html>
  );
}
