import type { Metadata, Viewport } from "next"
import { Geist_Mono, Inter, Instrument_Serif } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { seo, shop } from "@/lib/content"
import { brandHex, siteUrl } from "@/lib/site"
import { cn } from "@/lib/utils"

// Body + UI: Inter — SF-like, excellent on low-end Android screens, tabular figures for prices.
const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

// Display: Instrument Serif — editorial, barber-heritage feel. Headlines only (type-display / type-headline).
const fontDisplay = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

// Adds `motion` to <html> before first paint when JS runs and reduced motion is off.
// CSS only hides [data-reveal] elements under `.motion`, so no-JS and reduced-motion users see everything.
const motionScript = `(function(){try{if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("motion")}}catch(e){}})()`

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: seo.title, template: `%s · ${shop.name}` },
  description: seo.description,
  keywords: seo.keywords,
  applicationName: shop.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: "/",
    siteName: shop.name,
    title: seo.title,
    description: seo.description,
  },
  twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
  // Phone numbers are real links already; stop iOS from restyling them.
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: brandHex.obsidian },
    { media: "(prefers-color-scheme: light)", color: brandHex.paper },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontSans.variable,
        fontDisplay.variable,
        fontMono.variable
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:h-11 focus:items-center focus:rounded-full focus:bg-primary focus:px-5 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        {/* Toaster and TooltipProvider are NOT global: they cost ~35KB gzip on every page.
            Mount them where needed (Toaster lazily inside the booking flow, Phase 11). */}
        {/* Smooth scrolling (GSAP + Lenis) belongs to the home page only: the staff screens stay light and native. */}
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
