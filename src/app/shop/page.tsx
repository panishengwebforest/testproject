import type { Metadata } from "next";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CategorySection } from "@/components/home/CategorySection";
import { Testimonials } from "@/components/home/Testimonials";
import { Newsletter } from "@/components/home/Newsletter";
import { ProductListing } from "@/components/product/ProductListing";
export const metadata: Metadata = { title: "Shop", description: "Shop HARMELY HARVEST face and body care.", alternates: { canonical: "/shop" } };
export default async function Shop({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams, query = typeof q === "string" ? q : "";
  return <><div className="wrap py-14"><SectionHeading as="h1" bold="Shop" light="the collection" className="mb-10" /><ProductListing key={query} initialQuery={query} /></div><CategorySection /><Testimonials /><Newsletter /></>;
}
