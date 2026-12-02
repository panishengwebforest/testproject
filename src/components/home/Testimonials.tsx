import { products, testimonials } from "@/lib/products";
import { Button } from "@/components/common/Button";
import { SectionHeading } from "@/components/common/SectionHeading";
export function Testimonials() {
  const p = products.find((x) => x.marketplaceRating), r = p?.marketplaceRating;
  return <section className="section wrap">{testimonials.length > 0
    ? <><SectionHeading bold="In our customers’" light="words" className="mb-10" /><div className="grid gap-6 md:grid-cols-3">{testimonials.map((t) => <figure key={t.quote} className="rounded-3xl bg-cream p-7"><blockquote className="leading-relaxed">{t.quote}</blockquote><figcaption className="mt-4 text-sm font-semibold">{t.name}, {t.source}</figcaption></figure>)}</div></>
    : <div className="grid items-center gap-8 md:grid-cols-2"><SectionHeading bold="Real reviews," light="at the source" text="We only publish genuine customer reviews. Read them directly on the marketplace listing." />{p && r && <div className="md:text-right"><p className="text-6xl font-bold tracking-tight">{r.value}<span className="text-2xl font-light"> / 5</span></p><p className="mt-2 mb-6 text-sm opacity-80">{p.name}: {r.count} ratings on {r.marketplace}, seen {r.asOf}</p><Button href={p.marketplaces.flipkart} variant="outline">Read reviews on Flipkart</Button></div>}</div>}</section>;
}
