import Image from "next/image";
import Link from "next/link";
import { brand, categories } from "@/lib/products";
import { Wordmark } from "@/components/common/Wordmark";
const A = ({ href, children }: { href: string; children: React.ReactNode }) => href.startsWith("http")
  ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block py-1.5 hover:underline">{children}</a>
  : <Link href={href} className="inline-block py-1.5 hover:underline">{children}</Link>;
const Col = ({ title, links }: { title: string; links: [string, string][] }) => (
  <div><h2 className="mb-3 text-sm font-bold">{title}</h2><ul className="text-sm text-ivory/80">{links.map(([l, h]) => <li key={l}><A href={h}>{l}</A></li>)}</ul></div>
);
export function Footer() {
  const social = Object.entries(brand.social).filter((s): s is [string, string] => !!s[1]);
  const contact = [brand.contact.email, brand.contact.phone, brand.contact.address].filter(Boolean);
  return (
    <footer className="bg-charcoal text-ivory">
      <div className="wrap grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Image src="/images/farmer-mark.png" alt="" width={44} height={78} className="mb-5 brightness-0 invert" />
          <Wordmark className="text-xl" /><p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/75">{brand.description}</p>
          {social.length > 0 && <ul className="mt-4 flex gap-4 text-sm capitalize">{social.map(([n, u]) => <li key={n}><A href={u}>{n}</A></li>)}</ul>}
        </div>
        <Col title="Explore" links={[["Home", "/"], ["Shop", "/shop"], ["About Us", "/about"], ["Wishlist", "/wishlist"], ["Cart", "/cart"]]} />
        <Col title="Categories" links={categories.map((c) => [c.name, `/category/${c.slug}`])} />
        <div>
          <Col title="Shop and contact" links={[["Amazon", brand.stores.amazon], ["Flipkart", brand.stores.flipkart], ["Contact us", "/contact"]]} />
          {contact.map((c) => <p key={c} className="text-sm text-ivory/80">{c}</p>)}
        </div>
      </div>
      <p className="wrap border-t border-ivory/15 py-6 text-xs text-ivory/70">© {new Date().getFullYear()} HARMELY HARVEST. All rights reserved.</p>
    </footer>
  );
}
