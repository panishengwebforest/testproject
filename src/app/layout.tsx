import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SmoothScroll } from "@/components/common/SmoothScroll";
import { Cursor } from "@/components/common/Cursor";
import { siteUrl } from "@/lib/products";
import "./globals.css";

/** Display: high-contrast editorial serif. UI/body: clean grotesk. */
const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

const description = "Thoughtfully formulated skincare inspired by nature and science. Explore HARMELY HARVEST in 3D.";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "HARMELY HARVEST | Nature Meets Skincare Science", template: "%s | HARMELY HARVEST" },
  description,
  openGraph: { siteName: "HARMELY HARVEST", type: "website", locale: "en_IN", images: ["/images/products/face-wash/fw-1.jpg"] },
  icons: { icon: "/images/farmer-mark.png" },
};
export const viewport: Viewport = { themeColor: "#F6F1E7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable}`} data-scroll-behavior="smooth"><body>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ivory focus:px-4 focus:py-2">Skip to content</a>
      <SmoothScroll />
      <AnnouncementBar /><Header /><main id="main">{children}</main><Footer />
      <Cursor />
    </body></html>
  );
}
