import type { Metadata } from "next";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CartView } from "@/components/product/CartView";
export const metadata: Metadata = { title: "Cart", description: "Your HARMELY HARVEST cart, saved in this browser.", robots: { index: false } };
export default function Page() { return <div className="wrap py-14"><SectionHeading as="h1" bold="Your" light="cart" className="mb-10" /><CartView /></div>; }
