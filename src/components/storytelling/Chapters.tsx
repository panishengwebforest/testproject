"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { KeyboardEvent } from "react";
import { brand, money } from "@/lib/products";
import { Button } from "@/components/common/Button";
import { MarketplaceButtons } from "@/components/product/MarketplaceButtons";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import type { Product } from "@/types/product";
import { Chapter, Eyebrow, useSceneFailed, type StoryProps } from "./Chapter";

const pad = (n: number) => String(n).padStart(2, "0");
/** "3% AHA-BHA" from "3% AHA-BHA Face Wash" (never invented: read from the product name). */
const formula = (p: Product) => p.name.match(/^[\d.]+%\s*[A-Z-]+/)?.[0] ?? p.type;
const freeFrom = (p: Product) => {
  const list = p.freeFrom.filter((x) => x !== "Cruelty");
  return `${list.join(" · ")} free${p.freeFrom.includes("Cruelty") ? " · Cruelty-free" : ""}`;
};
const ease = [0.16, 1, 0.3, 1] as const;

// ── 01 Awaken ────────────────────────────────────────────────────────────────
export function Awaken({ face }: StoryProps) {
  const failed = useSceneFailed();
  return (
    <Chapter id="awaken" fallback={[face]} fallbackSide="center">
      {failed && (
        <div className="pt-[16svh] text-center">
          <p className="font-display text-[clamp(4.6rem,15vw,15rem)] font-light leading-[0.84] tracking-[-0.035em] text-forest" aria-hidden>Skin,<br /><em>Harvested.</em></p>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-8 pb-8 lg:pb-12">
        <div className="max-w-[19rem]">
          <p className="eyebrow opacity-70" data-split>{brand.tagline}</p>
          <p className="mt-4 text-[0.95rem] leading-relaxed opacity-85" data-fade>{brand.description}</p>
          <div className="mt-5 flex gap-7" data-fade>
            <a href="#label" className="link-u eyebrow">Begin the ritual</a>
            <a href="#shop" className="link-u eyebrow">Shop</a>
          </div>
        </div>
        <div className="hidden items-end gap-6 text-right lg:flex" data-fade>
          <div>
            <p className="caption">{formula(face)} · {face.variants[0]}</p>
            <p className="caption mt-1">{face.ingredients.map((i) => i.name.replace(" Acid", "")).join(" · ")}</p>
          </div>
          <div className="scroll-cue flex flex-col items-center gap-3" aria-hidden><p className="eyebrow opacity-60 [writing-mode:vertical-rl]">Scroll</p><span /></div>
        </div>
      </div>
    </Chapter>
  );
}

// ── 02 The Label ─────────────────────────────────────────────────────────────
export function TheLabel({ face }: StoryProps) {
  return (
    <Chapter id="label" className="flex items-end pb-10 lg:items-center lg:pb-0" fallback={[face]} fallbackSide="left">
      <div className="w-full lg:ml-[60%] lg:max-w-[28rem]">
        <Eyebrow id="label" />
        <h2 id="label-title" className="h-display mt-4 text-[clamp(2.6rem,5vw,5.2rem)]" data-split>Every acid, <em>named plainly.</em></h2>
        <p className="mt-5 max-w-sm leading-relaxed opacity-80" data-fade>{face.description}</p>
        <ol className="mt-7 hidden lg:block">
          {face.benefits.map((b, i) => (
            <li key={b.title} className="card-line grid grid-cols-[2.75rem_1fr] gap-3 py-3" data-fade>
              <span className="numeral text-xl leading-none opacity-60">{pad(i + 1)}</span>
              <span><span className="block text-sm font-semibold">{b.title}</span><span className="block text-sm opacity-65">{b.text}</span></span>
            </li>
          ))}
        </ol>
        <p className="caption mt-5" data-fade>{freeFrom(face)}</p>
      </div>
    </Chapter>
  );
}

// ── 03 The Science ───────────────────────────────────────────────────────────
export function TheScience({ face }: StoryProps) {
  const store = useSceneStore();
  const active = useProductScene((s) => s.activeIngredient), items = face.ingredients.slice(0, 3);
  const ing = items[active] ?? items[0];
  return (
    <Chapter id="science" className="flex items-end pb-10 lg:items-center lg:pb-0" fallback={[face]}>
      <div className="w-full max-w-[25rem]">
        <Eyebrow id="science" />
        <h2 id="science-title" className="h-display mt-4 text-[clamp(2.6rem,4.8vw,5rem)]" data-split>Three acids. <em>One clear purpose.</em></h2>
        <div className="mt-6 min-h-[9.5rem] overflow-hidden lg:mt-9 lg:min-h-[12rem]" aria-live="polite" data-fade>
          <AnimatePresence mode="wait">
            <motion.div key={ing.name} initial={{ y: 28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -18, opacity: 0 }} transition={{ duration: 0.6, ease }}>
              <div className="flex items-baseline gap-4">
                <span className="numeral text-[clamp(3.4rem,6vw,5.6rem)] leading-none">{ing.amount}</span>
                <span className="eyebrow opacity-60">{ing.family}</span>
              </div>
              <p className="mt-2 font-display text-3xl">{ing.name}</p>
              <p className="mt-2 max-w-xs text-sm leading-relaxed opacity-75">{ing.role}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3" role="group" aria-label="Face Wash ingredients" data-fade>
          {items.map((x, i) => (
            <button key={x.name} type="button" onClick={() => store.set({ note: { productId: face.id, index: i } })} className="group text-left" aria-label={`${x.name}: details`}>
              <span className={`block h-px w-full transition-colors duration-700 ${i === active ? "bg-ivory" : "bg-ivory/25"}`} />
              <span className={`mt-2 block text-[0.65rem] font-semibold uppercase tracking-[0.18em] transition-opacity ${i === active ? "opacity-100" : "opacity-50 group-hover:opacity-80"}`}>{pad(i + 1)} {x.name.replace(" Acid", "")}</span>
            </button>
          ))}
        </div>
      </div>
    </Chapter>
  );
}

// ── 04 The Shift ─────────────────────────────────────────────────────────────
export function TheShift() {
  return (
    <Chapter id="shift" className="flex items-end pb-12 lg:items-center lg:pb-0">
      <div className="max-w-[30rem]">
        <Eyebrow id="shift" />
        <h2 id="shift-title" className="h-display mt-4 text-[clamp(2.8rem,5.6vw,6rem)]" data-split>From face to body, <em>one ritual.</em></h2>
      </div>
    </Chapter>
  );
}

// ── 05 Immersion ─────────────────────────────────────────────────────────────
export function Immersion({ body }: StoryProps) {
  const store = useSceneStore();
  return (
    <Chapter id="immersion" className="flex items-end pb-10 lg:items-center lg:pb-0" fallback={[body]}>
      <div className="w-full max-w-[30rem]">
        <Eyebrow id="immersion" />
        <h2 id="immersion-title" className="h-display mt-3 text-[clamp(2.2rem,5vw,5.2rem)] lg:mt-4" data-split>The same care, <em>head to toe.</em></h2>
        <p className="mt-3 max-w-sm text-[0.92rem] leading-relaxed opacity-80 lg:mt-5 lg:text-base" data-fade>{body.description}</p>
        <ul className="mt-4 grid grid-cols-2 gap-x-6 lg:mt-7">
          {body.ingredients.map((x, i) => (
            <li key={x.name} data-fade>
              <button type="button" onClick={() => store.set({ note: { productId: body.id, index: i } })} className="card-line group w-full py-2.5 text-left lg:py-3" data-cursor="Open">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-lg leading-tight lg:text-xl">{x.name}</span>
                  <span className="numeral text-lg opacity-70">{x.amount ?? ""}</span>
                </span>
                <span className="mt-1 hidden text-xs leading-relaxed opacity-60 transition-opacity group-hover:opacity-90 sm:block">{x.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Chapter>
  );
}

// ── 06 The Pair ──────────────────────────────────────────────────────────────
export function ThePair({ face, body }: StoryProps) {
  const store = useSceneStore();
  const selected = useProductScene((s) => s.selected);
  const key = (p: Product) => (e: KeyboardEvent) => {
    const who = p.id === face.id ? "face" : "body";
    if (e.key === "ArrowLeft") store.input[who] -= 0.35; else if (e.key === "ArrowRight") store.input[who] += 0.35; else return;
    e.preventDefault();
  };
  const card = (p: Product, align: "left" | "right") => {
    const on = selected === p.id;
    return (
      <div className={`max-w-[17rem] ${align === "right" ? "ml-auto text-right" : ""}`} data-fade>
        <p className="eyebrow opacity-60">{p.type} · {p.variants[0]}</p>
        <button type="button" aria-pressed={on} onKeyDown={key(p)} onClick={() => store.set({ selected: on ? null : p.id })}
          onPointerEnter={() => { store.input.hover = p.id === face.id ? "face" : "body"; }} onPointerLeave={() => { store.input.hover = null; }}
          className="mt-2 font-display text-[1.7rem] leading-tight transition-opacity hover:opacity-80" aria-label={`${p.name}: ${on ? "release" : "focus"} (arrow keys rotate)`}>
          {p.name}
        </button>
        <div className={`grid transition-[grid-template-rows,opacity] duration-700 ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="overflow-hidden">
            <p className="mt-3 text-sm leading-relaxed opacity-75">{p.shortDescription}</p>
            <Link href={`/product/${p.slug}`} className="link-u eyebrow mt-3" tabIndex={on ? 0 : -1}>View details</Link>
          </div>
        </div>
      </div>
    );
  };
  return (
    <Chapter id="pair" className="flex flex-col justify-between pb-10 pt-[11svh] lg:pb-12" fallback={[face, body]} fallbackSide="center">
      <div className="text-center">
        <Eyebrow id="pair" />
        <h2 id="pair-title" className="h-display mx-auto mt-3 text-[clamp(2.2rem,3.5vw,3.7rem)]" data-split>Face and body, <em>in balance.</em></h2>
      </div>
      <div className="grid grid-cols-2 items-end gap-6">
        {card(face, "left")}
        {card(body, "right")}
      </div>
      <p className="caption absolute bottom-12 left-1/2 hidden -translate-x-1/2 lg:block" data-fade>Hover to lift · Click to focus · Drag to turn</p>
    </Chapter>
  );
}

// ── 07 Roots ─────────────────────────────────────────────────────────────────
export function Roots({ face, body }: StoryProps) {
  return (
    <Chapter id="roots" className="flex items-end pb-12 lg:items-center lg:pb-0" fallback={[face, body]}>
      <figure className="w-full max-w-[34rem]">
        <Eyebrow id="roots" />
        <blockquote id="roots-title" className="h-display mt-5 text-[clamp(2.8rem,5.6vw,6rem)]" data-split>Good skin is tended, <em>not forced.</em></blockquote>
        <figcaption className="mt-6 max-w-sm leading-relaxed opacity-80" data-fade>We begin with a purpose, choose ingredients that serve it, and name them plainly on the label.</figcaption>
        <div className="mt-7" data-fade><Link href="/about" className="link-u eyebrow">Our philosophy</Link></div>
      </figure>
    </Chapter>
  );
}

// ── 08 Begin Your Ritual ─────────────────────────────────────────────────────
function ShopCard({ p, align }: { p: Product; align: "left" | "right" }) {
  return (
    <article className={`rounded-sm bg-ivory/80 p-6 backdrop-blur-sm lg:max-w-[20rem] lg:bg-transparent lg:p-0 lg:backdrop-blur-none ${align === "right" ? "lg:ml-auto" : ""}`} data-fade>
      <p className="eyebrow opacity-60">{p.type} · {p.variants[0]}</p>
      <h3 className="mt-2 font-display text-[1.9rem] leading-[1.05]">{p.name}</h3>
      <p className="mt-3 text-sm leading-relaxed opacity-70">{p.shortDescription}</p>
      {p.price != null && (
        <p className="mt-4 flex items-baseline gap-3">
          <span className="numeral text-3xl">{money(p.price, p.currency)}</span>
          {p.originalPrice != null && <s className="text-sm opacity-45">{money(p.originalPrice, p.currency)}</s>}
          {p.marketplaceRating && <span className="caption">{p.marketplaceRating.value} / 5 on {p.marketplaceRating.marketplace}</span>}
        </p>
      )}
      <div className="card-line mt-5 space-y-3 pt-5">
        <Button href={`/product/${p.slug}`} variant="outline" className="w-full">View details</Button>
        <MarketplaceButtons product={p} compact />
      </div>
      {p.priceNote && <p className="mt-3 text-[0.65rem] leading-relaxed opacity-50">{p.priceNote}</p>}
    </article>
  );
}

export function BeginRitual({ face, body }: StoryProps) {
  const failed = useSceneFailed();
  return (
    <Chapter id="begin" anchor="shop" flow className="flex flex-col pb-16 pt-[14svh] lg:pb-20" fallback={failed ? [face, body] : undefined} fallbackSide="center">
      <div className="text-center">
        <Eyebrow id="begin" />
        <h2 id="begin-title" className="h-display mt-3 text-[clamp(2.6rem,5vw,5.4rem)]" data-split>Begin your <em>ritual.</em></h2>
      </div>
      <div className="mt-[46svh] grid flex-1 gap-5 lg:mt-0 lg:grid-cols-[1fr_1fr_1fr] lg:items-center">
        <ShopCard p={face} align="left" />
        <div className="hidden lg:block" />
        <ShopCard p={body} align="right" />
      </div>
    </Chapter>
  );
}
