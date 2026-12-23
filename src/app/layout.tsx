import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/store";
import { BottomNav, Splash, Toast, ZonePreview } from "@/components/ui";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const title = "Y A COURANT ?";
const description = "Courant et eau, quartier par quartier. Information communautaire, non vérifiée officiellement.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title, description,
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  openGraph: { title, description, type: "website", locale: "fr_FR", images: [{ url: "/og.png", width: 1200, height: 630, alt: title }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#fffcf5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* avant le premier affichage : prépare l'écran d'introduction (sauf si l'utilisateur réduit les animations) */}
        <script dangerouslySetInnerHTML={{ __html: 'if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("boot","splash-wait")' }} />
      </head>
      <body>
        <Splash />
        <AppProvider>
          <main className="app">{children}</main>
          <BottomNav />
          <Toast />
          <ZonePreview />
        </AppProvider>
      </body>
    </html>
  );
}
