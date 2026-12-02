import Image from "next/image";
import Link from "next/link";
import { byCategory, categories } from "@/lib/products";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Reveal } from "@/components/common/Reveal";
export function CategorySection() {
  return <section className="section bg-cream"><div className="wrap"><SectionHeading bold="Shop" light="by category" className="mb-12" /><Reveal stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">{categories.map((c, i) => {
    const list = byCategory(c.slug), img = list[0]?.fallbackImage;
    return <Link key={c.id} href={`/category/${c.slug}`} className={`group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-3xl p-6 ${i < 2 ? "lg:col-span-3 lg:min-h-96" : "lg:col-span-2"} ${list.length ? "stage text-charcoal" : "bg-ivory"}`}>
      <div className="specks absolute inset-0 opacity-15" />
      {img && <div className="absolute inset-y-6 right-6 w-1/3 overflow-hidden rounded-2xl bg-white transition-transform duration-500 group-hover:-translate-y-2"><Image src={img} alt="" fill sizes="220px" className="object-contain p-2" /></div>}
      <h3 className="relative text-2xl font-bold">{c.name}</h3><p className="relative mt-1 text-sm">{list.length ? `${list.length} product${list.length > 1 ? "s" : ""}` : "Coming soon"}</p></Link>;
  })}</Reveal></div></section>;
}
