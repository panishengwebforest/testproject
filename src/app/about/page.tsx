import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/common/Button";
import { Reveal } from "@/components/common/Reveal";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { SectionHeading } from "@/components/common/SectionHeading";
export const metadata: Metadata = { title: "About Us", description: "The philosophy behind HARMELY HARVEST: where nature meets skincare science.", alternates: { canonical: "/about" } };
const VALUES = [["Clarity", "We name the ingredients that matter and say what they are there to do."], ["Balance", "Nature inspires us. Science keeps us precise."], ["Simplicity", "Everyday essentials that are easy to understand and easy to use."], ["Honesty", "We would rather leave a space blank than fill it with a claim we cannot support."]];
export default function About() {
  return <>
    <section className="wrap grid items-center gap-12 py-14 lg:grid-cols-[1.3fr_1fr]"><SectionHeading as="h1" bold="Skincare should be thoughtful," light="effective and inspired by the balance of nature and science." /><div className="stage relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-[2.5rem]"><div className="specks absolute inset-0 opacity-20" /><Image src="/images/farmer-mark.png" alt="The HARMELY HARVEST farmer" width={260} height={460} className="absolute inset-0 m-auto h-3/5 w-auto brightness-0 opacity-80" priority /></div></section>
    <section className="dark-scene section"><div className="wrap"><SectionHeading bold="Our" light="philosophy" text="Good skin is tended, not forced. We think of skincare the way a grower thinks of a field: pay attention, use what works, and give it time." /></div></section>
    <section className="section wrap grid items-center gap-12 lg:grid-cols-2"><Reveal><div className="relative aspect-square overflow-hidden rounded-[2.5rem]"><Image src="/images/products/face-wash/fw-3.jpg" alt="Face wash with its key ingredients: glycolic, lactic and salicylic acid" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" /></div></Reveal><div className="space-y-14"><SectionHeading bold="Nature meets" light="science" text="Our formulations begin with well-known ingredient families, including AHA, BHA and PHA acids, and place them in washes made for everyday routines." /><SectionHeading bold="Our approach" light="to skincare" text="Choose a purpose. Select ingredients that serve it. Put them plainly on the label." /></div></section>
    <section className="section bg-cream"><div className="wrap grid gap-12 lg:grid-cols-[1fr_1.5fr]"><SectionHeading bold="What we" light="value" /><Reveal stagger className="grid gap-10 sm:grid-cols-2">{VALUES.map(([t, d]) => <div key={t}><h3 className="text-xl font-bold">{t}</h3><p className="mt-2 leading-relaxed opacity-80">{d}</p></div>)}</Reveal></div></section>
    <WhyChooseUs />
    <section className="section wrap grid items-end gap-8 md:grid-cols-[1.5fr_1fr]"><SectionHeading bold="How we develop" light="products" text="We focus on one product at a time, starting with face and body cleansing. New categories will open when there is something worth adding to them." /><div className="md:text-right"><Button href="/shop">Explore Products</Button></div></section>
  </>;
}
