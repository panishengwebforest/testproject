import type { Metadata } from "next";
import { ContactForm } from "@/components/common/ContactForm";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Button } from "@/components/common/Button";
import { brand } from "@/lib/products";
export const metadata: Metadata = { title: "Contact", description: "Contact HARMELY HARVEST.", alternates: { canonical: "/contact" } };
export default function Contact() {
  const c = Object.values(brand.contact).filter(Boolean);
  return <div className="wrap grid gap-14 py-14 lg:grid-cols-2"><div><SectionHeading as="h1" bold="Say" light="hello" text="This form is a local demo: your message is saved only in this browser and is not emailed to us. For help with an order, contact the marketplace you bought from." />{c.map((x) => <p key={x} className="mt-4">{x}</p>)}<div className="mt-8 flex flex-wrap gap-3"><Button href={brand.stores.amazon} variant="outline">Amazon</Button><Button href={brand.stores.flipkart} variant="outline">Flipkart</Button></div></div><div className="rounded-[2rem] bg-cream p-6 sm:p-10"><ContactForm /></div></div>;
}
