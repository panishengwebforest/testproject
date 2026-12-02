import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { siteUrl } from "@/lib/products";
import "./globals.css";
const font = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const description = "Thoughtfully formulated skincare inspired by nature and science. Explore HARMELY HARVEST in 3D.";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "HARMELY HARVEST | Nature Meets Skincare Science", template: "%s | HARMELY HARVEST" },
  description,
  openGraph: { siteName: "HARMELY HARVEST", type: "website", locale: "en_IN", images: ["/images/products/face-wash/fw-1.jpg"] },
  icons: { icon: "/images/farmer-mark.png" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={font.variable} data-scroll-behavior="smooth"><body>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ivory focus:px-4 focus:py-2">Skip to content</a>
      <AnnouncementBar /><Header /><main id="main">{children}</main><Footer />
    </body></html>
  );
}
