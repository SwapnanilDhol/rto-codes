import type { Metadata, Viewport } from "next";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { ThemeProvider } from "@/components/ThemeProvider";
import SiteNav from "@/components/SiteNav";
import { siteConfig } from "@/lib/site";
import "./globals.css";

// Keep in sync with resolveTheme() in ThemeProvider.
const themeInitScript = `(function(){try{var s=localStorage.getItem("rto-theme");var t=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.dataset.theme=t}catch(e){}})()`;

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: "RTO.codes | India RTO Code Lookup",
    template: "%s | RTO.codes",
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  category: "reference",
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: "RTO.codes | India RTO Code Lookup",
    description: siteConfig.description,
    locale: siteConfig.locale,
    // Share images come from the opengraph-image / twitter-image files, so every
    // page inherits one even when it sets its own openGraph fields.
  },
  twitter: {
    card: "summary_large_image",
    title: "RTO.codes | India RTO Code Lookup",
    description: siteConfig.description,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const logoUrl = `${siteConfig.url}/icon.svg`;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Blocking inline script: sets the theme class before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta property="og:logo" content={logoUrl} />
      </head>
      <body className="h-full antialiased">
        <ThemeProvider>
          <SiteNav />
          {children}
        </ThemeProvider>
        <GoogleAnalytics measurementId={gaId} />
      </body>
    </html>
  );
}
