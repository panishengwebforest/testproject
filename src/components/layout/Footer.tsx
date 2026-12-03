import Image from "next/image";
import Link from "next/link";
import { brand, categories } from "@/lib/products";
import { Wordmark } from "@/components/common/Wordmark";

const A = ({ href, children }: { href: string; children: React.ReactNode }) => href.startsWith("http")
  ? <a href={href} target="_blank" rel="noopener noreferrer" className="link-u">{children}</a>
  : <Link href={href} className="link-u">{children}</Link>;
const Col = ({ title, links }: { title: string; links: [string, string][] }) => (
  <div><h2 className="eyebrow mb-5 text-ivory/50">{title}</h2><ul className="space-y-1.5 text-sm text-ivory/85">{links.map(([l, h]) => <li key={l}><A href={h}>{l}</A></li>)}</ul></div>
);

export function Footer() {
  const social = Object.entries(brand.social).filter((s): s is [string, string] => !!s[1]);
  const contact = [brand.contact.email, brand.contact.phone, brand.contact.address].filter(Boolean);
  return (
    <footer className="relative z-10 bg-forest text-ivory">
      <div className="wrap pt-20">
        <p className="max-w-3xl font-display text-[clamp(2.4rem,5vw,4.6rem)] font-light leading-[0.95] tracking-[-0.02em]">
          {brand.tagline.split(" ").slice(0, 2).join(" ")} <em>{brand.tagline.split(" ").slice(2).join(" ")}.</em>
        </p>
        <hr className="hairline mt-14" />
      </div>
      <div className="wrap grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <Image src="/images/farmer-mark.png" alt="" width={36} height={64} className="mb-5 brightness-0 invert" />
          <Wordmark className="text-base" /><p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/65">{brand.description}</p>
          {social.length > 0 && <ul className="mt-4 flex gap-4 text-sm capitalize">{social.map(([n, u]) => <li key={n}><A href={u}>{n}</A></li>)}</ul>}
        </div>
        <Col title="Explore" links={[["Home", "/"], ["Shop", "/shop"], ["About Us", "/about"], ["Wishlist", "/wishlist"], ["Cart", "/cart"]]} />
        <Col title="Categories" links={categories.map((c) => [c.name, `/category/${c.slug}`])} />
        <div>
          <Col title="Shop and contact" links={[["Amazon", brand.stores.amazon], ["Flipkart", brand.stores.flipkart], ["Contact us", "/contact"]]} />
          {contact.map((c) => <p key={c} className="text-sm text-ivory/80">{c}</p>)}
        </div>
      </div>
      <p className="wrap border-t border-ivory/12 py-6 text-[0.7rem] uppercase tracking-[0.18em] text-ivory/50">© {new Date().getFullYear()} HARMELY HARVEST. All rights reserved.</p>
    </footer>
  );
}
