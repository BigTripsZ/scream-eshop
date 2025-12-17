import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Aladin, Nova_Cut } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})

const aladin = Aladin({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-aladdin",
  display: "swap",
})

const novaCut = Nova_Cut({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-nova-cut",
  display: "swap",
})

export const metadata: Metadata = {
  title: "Scream eShop™ | Premium Quality Unsaturated eWhore Packs, Guides & More...",
  description: "Premium Quality Unsaturated eWhore Packs, Guides & More... by the Scream eShop™",
  keywords: ["ewhore packs", "ewhore", "model", "huge", "new", "latest", "2025", "2026", "photos", "videos", "pics", "vids", "unsaturated", "leak", "leaks", "high quality", "size", "GB", "hf", "hackforums", "craxpro", "leakshub", "cracked.io", "cracked", "forum", "mega.nz", "dropbox leak", "google drive leak", "telegram channels", "pack leak", "verification", "verif", "nudes", "adult content", "social engineering", "stolen", "breachforums", "nulled.to", "leakbase", "sinister.ly", "combo list", "hq packs", "premium pack", "onlyfans leak", "fansly leak", "model pack", "private vids", "mega link", "scream eshop", "crypto payments", "telegram", "shop", "payments", "Crypto"],
  icons: {
    icon: process.env.NEXT_PUBLIC_LOGO_URL || "/favicon.ico",
    shortcut: process.env.NEXT_PUBLIC_LOGO_URL || "/favicon.ico",
    apple: process.env.NEXT_PUBLIC_LOGO_URL || "/apple-icon.png",
  },
  openGraph: {
    title: "Scream eShop™ | Premium Digital Products",
    description:
      "High Premium Quality Unsaturated eWhore Packs, Guides & More... Secure crypto payments. Fast delivery via Telegram. 24/7 support available.",
    type: "website",
    siteName: "Scream eShop™",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://scream-eshop.vercel.app",
    locale: "en_US",
    images: [
      {
        url: process.env.NEXT_PUBLIC_LOGO_URL || "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Scream eShop™ - High Premium Quality Unsaturated eWhore Packs, Guides & More...",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Scream eShop™ | Premium Quality Products...",
    description: "High Premium Quality Unsaturated eWhore Packs, Guides & More... Secure crypto payments. Fast delivery.",
    images: [process.env.NEXT_PUBLIC_LOGO_URL || "/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  viewport: "width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes",
}

export const viewport: Viewport = {
  themeColor: "#050508",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${aladin.variable} ${novaCut.variable}`}>
      <body className="font-sans antialiased">
        <Script id="content-protection" strategy="afterInteractive">
          {`
            // Disable right-click context menu
            document.addEventListener('contextmenu', (e) => e.preventDefault());
            
            // Disable text selection
            document.addEventListener('selectstart', (e) => e.preventDefault());
            
            // Disable drag for images and other media
            document.addEventListener('dragstart', (e) => {
              if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') {
                e.preventDefault();
              }
            });
            
            // Disable long press on mobile (touch and hold)
            let pressTimer;
            document.addEventListener('touchstart', (e) => {
              pressTimer = setTimeout(() => {
                e.preventDefault();
              }, 500);
            });
            
            document.addEventListener('touchend', () => {
              clearTimeout(pressTimer);
            });
            
            document.addEventListener('touchmove', () => {
              clearTimeout(pressTimer);
            });
            
            // Disable common keyboard shortcuts for saving/printing
            document.addEventListener('keydown', (e) => {
              // Disable Ctrl+S, Ctrl+P, Ctrl+U (view source), F12 (dev tools)
              if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'p' || e.key === 'u')) {
                e.preventDefault();
              }
              if (e.key === 'F12') {
                e.preventDefault();
              }
            });
          `}
        </Script>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
