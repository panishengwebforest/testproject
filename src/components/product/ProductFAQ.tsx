import type { Product } from "@/types/product";
import { Accordion } from "@/components/common/Accordion";
import { SectionHeading } from "@/components/common/SectionHeading";
export const ProductFAQ = ({ product }: { product: Product }) => product.faqs.length ? <section className="section wrap grid gap-10 lg:grid-cols-[1fr_1.4fr]"><SectionHeading bold="Frequently" light="asked questions" /><Accordion items={product.faqs} /></section> : null;
