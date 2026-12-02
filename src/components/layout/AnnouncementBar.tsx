import Link from "next/link";
import { brand } from "@/lib/products";
export function AnnouncementBar() {
  return <Link href="/shop" className="block bg-charcoal px-4 py-2.5 text-center text-xs text-ivory hover:text-sage">{brand.announcement}</Link>;
}
