import Link from "next/link";
import { brand } from "@/lib/products";
export function AnnouncementBar() {
  return <Link href="/shop" className="block bg-forest px-4 py-2 text-center text-[0.65rem] font-medium uppercase tracking-[0.22em] text-ivory/85 transition-colors hover:text-ivory">{brand.announcement}</Link>;
}
