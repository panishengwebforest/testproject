import type { Metadata } from "next";
import { SectionHeading } from "@/components/common/SectionHeading";
import { WishlistView } from "@/components/product/CartView";
export const metadata: Metadata = { title: "Wishlist", description: "Your HARMELY HARVEST wishlist, saved in this browser.", robots: { index: false } };
export default function Page() { return <div className="wrap py-14"><SectionHeading as="h1" bold="Your" light="wishlist" className="mb-10" /><WishlistView /></div>; }
