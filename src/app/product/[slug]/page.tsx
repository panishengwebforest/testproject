import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { brand, getProduct, products, related, siteUrl } from "@/lib/products";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductInformation } from "@/components/product/ProductInformation";
import { IngredientDetails } from "@/components/product/IngredientDetails";
import { ProductFAQ } from "@/components/product/ProductFAQ";
import { ProductCard } from "@/components/product/ProductCard";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Reveal } from "@/components/common/Reveal";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => products.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = getProduct((await params).slug); if (!p) return {};
  return { title: p.name, description: p.description, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description: p.description, ...(p.images.length ? { images: p.images.slice(0, 1) } : {}) } };
}
export default async function Page({ params }: P) {
  const p = getProduct((await params).slug); if (!p) notFound();
  const rel = related(p);
  const info = ([["Product type", p.type], ["Net quantity", p.netQuantity], ["Key ingredients", p.ingredients.map((i) => i.name).join(", ")], ["Suitable skin type", p.skinType], ["Shelf life", p.shelfLife], ["Manufacturer", p.manufacturer]] as const).filter(([, v]) => v);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.id, description: p.description, brand: { "@type": "Brand", name: brand.name }, url: `${siteUrl}/product/${p.slug}`, ...(p.images.length ? { image: p.images.map((i) => siteUrl + i) } : {}) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="wrap grid gap-10 py-8 lg:grid-cols-2 lg:gap-16"><div className="min-w-0"><ProductGallery product={p} /></div><ProductInformation product={p} /></div>
      {p.benefits.length > 0 && <section className="section wrap"><SectionHeading bold="What it" light="does" className="mb-10" /><Reveal stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{p.benefits.map((b) => <div key={b.title} className="border-t border-forest/20 pt-5"><Check size={24} strokeWidth={1.5} aria-hidden /><h3 className="mt-3 font-bold">{b.title}</h3><p className="mt-2 text-sm leading-relaxed opacity-80">{b.text}</p></div>)}</Reveal>
        {p.freeFrom.length > 0 && <p className="mt-10 text-sm">As stated on the product listing: {p.freeFrom.map((f) => `${f.toLowerCase()} free`).join(", ")}.</p>}</section>}
      <section className="section wrap"><SectionHeading bold="Inside" light="the formula" className="mb-10" /><IngredientDetails ingredients={p.ingredients} /></section>
      {p.howToUse.length > 0 && <section className="dark-scene section"><div className="wrap"><SectionHeading bold="How" light="to use" className="mb-12" /><ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{p.howToUse.map((s, i) => <li key={s}><span className="text-5xl font-light text-sage">{i + 1}</span><p className="mt-3 leading-relaxed">{s}</p></li>)}</ol>{p.caution && <p className="mt-12 max-w-prose border-l-2 border-gold pl-5 leading-relaxed text-ivory/85">{p.caution}</p>}</div></section>}
      <section className="section wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]"><SectionHeading bold="Product" light="information" /><dl className="divide-y divide-forest/15 border-y border-forest/15">{info.map(([k, v]) => <div key={k} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr]"><dt className="opacity-75">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></section>
      <ProductFAQ product={p} />
      {rel.length > 0 && <section className="section bg-cream"><div className="wrap"><SectionHeading bold="You may" light="also like" className="mb-10" /><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{rel.map((x) => <ProductCard key={x.id} product={x} />)}</div></div></section>}
      <div className="pt-20"><RecentlyViewed exclude={[p.id, ...rel.map((x) => x.id)]} /></div>
    </>
  );
}
