import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Playfair_Display, EB_Garamond, Pinyon_Script } from "next/font/google";
import { getContent } from "@/lib/content";
import { shareMeta, siteUrl } from "@/lib/seo";
import { themeCss } from "@/lib/theme";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-display" });
const garamond = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body" });
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-script" });

export async function generateMetadata(): Promise<Metadata> {
  const w = await getContent();
  const couple = `${w.groom} & ${w.bride}`;
  return {
    metadataBase: new URL(siteUrl),
    applicationName: couple,
    keywords: [couple, `${w.groom} and ${w.bride}`, "wedding", "wedding invitation", "RSVP", w.dateLabel, w.ceremony.name, w.hashtag].filter(Boolean),
    authors: [{ name: couple }],
    creator: couple,
    category: "wedding",
    appleWebApp: { capable: true, title: couple, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false, email: false, address: false },
    ...shareMeta(w),
  };
}

export const viewport: Viewport = { themeColor: "#8a6a50", colorScheme: "light", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // fonts & colours chosen in the dashboard (validated in lib/theme.ts)
  const theme = themeCss((await getContent()).theme);
  // the dashboard keeps the original fonts, whatever the site uses
  const css = theme && `${theme}html:root:has(.db){--font-display:${playfair.style.fontFamily};--font-body:${garamond.style.fontFamily};--font-script:${script.style.fontFamily}}`;
  return (
    <html lang="en" className={`${playfair.variable} ${garamond.variable} ${script.variable}`}>
      {css && <head><style id="wedding-theme" dangerouslySetInnerHTML={{ __html: css }} /></head>}
      <body>
        {/* the opening shows before the page's JavaScript is ready (several seconds on slow phones). Remember a tap on its button
            in that gap, so Opening.tsx can open it once it loads instead of the tap doing nothing */}
        <Script id="early-env-tap" strategy="beforeInteractive">
          {`document.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest(".op.stage-closed .op-btn"))window.__envTap=1},true)`}
        </Script>
        {children}
      </body>
    </html>
  );
}
