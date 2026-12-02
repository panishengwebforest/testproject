import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategory } from "@/lib/products";
import { SectionHeading } from "@/components/common/SectionHeading";
import { ProductListing } from "@/components/product/ProductListing";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => categories.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const c = getCategory((await params).slug); return { title: c?.name, description: `Explore ${c?.name} from HARMELY HARVEST.`, alternates: { canonical: `/category/${c?.slug}` } }; }
export default async function Page({ params }: P) {
  const c = getCategory((await params).slug); if (!c) notFound();
  return <div className="wrap py-14"><SectionHeading as="h1" bold={c.name} className="mb-10" /><ProductListing fixedCategory={c.slug} /></div>;
}
