"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Minus, MoveHorizontal, Plus, RotateCcw, X } from "lucide-react";
import type { Product } from "@/types/product";
import { products } from "@/lib/products";
import { gsap, reducedMotion, ScrollTrigger } from "@/lib/animations";
import { Button } from "@/components/common/Button";
import { MarketplaceButtons } from "@/components/product/MarketplaceButtons";
import { createRig, SCENES, type Rig } from "@/components/3d/journey/keyframes";
import type { Interaction } from "@/components/3d/journey/JourneyScene";
import { hasWebGL } from "@/components/3d/Product3DViewer";

const JourneyScene = dynamic(() => import("@/components/3d/journey/JourneyScene"), { ssr: false });
const FACE = products.find((p) => p.shape === "face-wash")!, BODY = products.find((p) => p.shape === "body-wash")!;

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.bad ? null : this.props.children; }
}

/** One beat of the story. Sticky copy over the shared canvas; no scroll-jacking or pinning. */
function Scene({ id, tall = "h-[190svh]", side = "left", light, flat, fallback, children }: { id?: string; tall?: string; side?: "left" | "right" | "center"; light?: boolean; flat?: string; fallback?: ReactNode; children?: ReactNode }) {
  const align = side === "center" ? "items-end justify-center text-center lg:items-stretch" : side === "right" ? "items-end lg:items-center lg:justify-end" : "items-end lg:items-center lg:justify-start";
  return (
    <section id={id} data-scene className={`relative ${tall} ${light ? "text-forest" : "text-ivory"}`} style={flat ? { background: flat } : undefined}>
      <div className="sticky top-0 h-svh overflow-hidden">
        {fallback}
        <div data-copy className={`wrap relative flex h-full pb-28 pt-24 ${align}`}>{children}</div>
      </div>
    </section>
  );
}
const FallbackPack = ({ p, both, left }: { p: Product; both?: boolean; left?: boolean }) => (
  <div aria-hidden className={`absolute inset-x-0 top-20 flex h-[46%] items-center justify-center gap-6 opacity-95 lg:h-auto ${both ? "lg:inset-y-48" : `lg:inset-y-24 ${left ? "lg:right-1/2" : "lg:left-1/2"}`}`}>
    {(both ? [FACE, BODY] : [p]).map((x) => <div key={x.id} className="relative h-full w-40 lg:w-72"><Image src={CUTOUT[x.shape]} alt="" fill sizes="300px" className="object-contain" /></div>)}
  </div>
);
const CUTOUT: Record<string, string> = { "face-wash": "/images/products/face-wash/pack-cutout.webp", "body-wash": "/images/products/body-wash/bottle-cutout.webp" };
const H = ({ children, as: T = "h2" }: { children: ReactNode; as?: "h1" | "h2" }) => <T className="text-[clamp(1.75rem,4.8vw,4.6rem)] font-bold leading-[1.02] tracking-[-.035em]">{children}</T>;
const Light = ({ children }: { children: ReactNode }) => <span className="font-light">{children}</span>;

export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const rig = useRef<Rig>(null!), tl = useRef<gsap.core.Timeline>(null!);
  if (!rig.current) { const r = createRig(); rig.current = r.rig; tl.current = r.tl; }
  const input = useRef<Interaction>({ face: 0, body: 0, zoom: 1, intro: 0 });
  const [scene, setScene] = useState(0), [active, setActive] = useState(0), [visible, setVisible] = useState(true);
  const [state, setState] = useState<"load" | "on" | "ready" | "failed">("load");
  const [env, setEnv] = useState({ still: false, low: false });
  const [note, setNote] = useState<{ p: Product; i: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const still = reducedMotion();
    setEnv({ still, low: matchMedia("(max-width: 768px), (pointer: coarse)").matches });
    setState(hasWebGL() ? "on" : "failed");
    const el = root.current!, sections = [...el.querySelectorAll<HTMLElement>("[data-scene]")];
    let marks: [number, number][] = [];
    const head = { t: 0 };
    const measure = () => { marks = sections.map((s) => { const top = s.getBoundingClientRect().top + scrollY, extra = Math.max(0, s.offsetHeight - innerHeight); return [top + extra * 0.12, top + extra * 0.88]; }); };
    const update = () => {
      const y = scrollY; let s = 0;
      for (let i = 0; i < marks.length; i++) {
        if (y >= marks[i][0]) s = i;
        const next = marks[i + 1];
        if (next && y > marks[i][1] && y < next[0]) s = i + (y - marks[i][1]) / (next[0] - marks[i][1]);
      }
      if (still) { gsap.killTweensOf(head); head.t = Math.round(s); tl.current.time(head.t); }
      else gsap.to(head, { t: s, duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: () => { tl.current.time(head.t); } });
      setScene(Math.round(s));
      const m = marks[2], q = m ? (y - m[0]) / (m[1] - m[0]) : 0;
      setActive(Math.max(0, Math.min(FACE.ingredients.length - 1, Math.floor(q * FACE.ingredients.length))));
    };
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: update, onRefresh: () => { measure(); update(); } });
      ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onToggle: (t) => setVisible(t.isActive) });
      if (!still) sections.forEach((s, i) => {
        const copy = s.querySelector("[data-copy]");
        if (i > 0) gsap.fromTo(copy, { opacity: 0, y: 50 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: { trigger: s, start: "top 45%", end: "top 5%", scrub: true } });
        if (i < sections.length - 1) gsap.fromTo(copy, { opacity: 1, y: 0 }, { opacity: 0, y: -50, ease: "none", immediateRender: false, scrollTrigger: { trigger: s, start: "bottom 98%", end: "bottom 60%", scrub: true } });
      });
      if (!still) gsap.from("[data-hero] > *", { y: 46, opacity: 0, duration: 1.1, stagger: 0.14, delay: 0.5, ease: "power3.out" });
    }, el);
    measure(); update();
    return () => { ctx.revert(); gsap.killTweensOf(head); };
  }, []);
  useEffect(() => { setNote(null); setSelected(null); input.current.zoom = 1; input.current.face = 0; input.current.body = 0; }, [scene]);

  const fail = useCallback(() => setState("failed"), []);
  const onReady = useCallback(() => {
    setState("ready");
    if (reducedMotion()) input.current.intro = 1; else gsap.to(input.current, { intro: 1, duration: 2.4, ease: "power3.out" });
  }, []);
  const onIngredient = useCallback((p: Product, i: number) => setNote({ p, i }), []);
  const onSelect = useCallback((p: Product) => setSelected((s) => (s === p.id ? null : p.id)), []);
  const zoom = (f: number) => { input.current.zoom = Math.min(1.5, Math.max(0.8, input.current.zoom * f)); };

  const failed = state === "failed", light = scene === 5 || scene === 7;
  const bg = (i: number) => { if (!failed) return undefined; const k = SCENES[i]; const c = (r = 0, g = 0, b = 0) => `rgb(${[r, g, b].map((v) => Math.round(255 * Math.pow(v, 1 / 2.2))).join(" ")})`; return `radial-gradient(circle at 50% 40%, ${c(k.gr, k.gg, k.gb)}, ${c(k.er, k.eg, k.eb)})`; };
  const fb = (p: Product, both = false, left = false) => (failed ? <FallbackPack p={p} both={both} left={left} /> : undefined);
  const ing = FACE.ingredients[active], item = note && note.p.ingredients[note.i];

  return (
    <div ref={root} className="journey relative -mt-18 bg-[#0d2419]" data-state={state}>
      {!failed && (
        <div className="sticky top-0 z-0 h-svh" aria-label="Interactive 3D HARMELY HARVEST products" role="group">
          {state !== "load" && <Boundary onError={fail}><JourneyScene face={FACE} body={BODY} rig={rig} input={input} scene={scene} active={active} selected={selected} still={env.still} low={env.low} visible={visible} onIngredient={onIngredient} onSelect={onSelect} onReady={onReady} onLost={fail} /></Boundary>}
          <div className={`pointer-events-none absolute inset-0 grid place-items-center bg-[#0d2419] transition-opacity duration-1000 ${state === "ready" ? "opacity-0" : ""}`} aria-hidden={state === "ready"}><span className="loader" role="status"><span className="sr-only">Loading 3D experience</span></span></div>
          {state === "ready" && <div className={`absolute bottom-12 right-4 z-30 flex items-center gap-1 rounded-full p-1 backdrop-blur-md sm:right-6 ${light ? "bg-forest/10 text-forest" : "bg-white/12 text-ivory"}`}>
            <span className="hidden items-center gap-2 pl-4 pr-2 text-xs font-semibold sm:flex"><MoveHorizontal size={15} aria-hidden />Drag a product to rotate</span>
            <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => zoom(1.15)}><Plus size={17} /></button>
            <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => zoom(1 / 1.15)}><Minus size={17} /></button>
            <button type="button" className="icon-btn" aria-label="Reset view" onClick={() => { input.current.zoom = 1; input.current.face = 0; input.current.body = 0; }}><RotateCcw size={15} /></button>
          </div>}
          <AnimatePresence>{item && (
            <motion.div key={note.p.id + note.i} role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="absolute inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-3xl bg-ivory/95 p-6 text-forest shadow-2xl backdrop-blur">
              <button type="button" aria-label="Close ingredient" onClick={() => setNote(null)} className="icon-btn absolute right-2 top-2"><X size={18} /></button>
              <p className="text-sm">{[item.amount, item.family].filter(Boolean).join(" ")}</p><p className="mt-1 text-2xl font-bold tracking-tight">{item.name}</p><p className="mt-3 leading-relaxed">{item.description}</p><p className="mt-2 text-sm leading-relaxed">{item.role}</p>
            </motion.div>)}</AnimatePresence>
        </div>
      )}
      <div className={`story relative z-10 ${failed ? "" : "pointer-events-none -mt-[100svh]"}`}>
        {/* 01 Hero */}
        <Scene tall="h-[150svh]" flat={bg(0)} fallback={fb(FACE)}>
          <div data-hero className="max-w-xl">
            <H as="h1">Where Nature Meets <Light>Skincare Science</Light></H>
            <p className="mt-5 max-w-md leading-relaxed sm:text-lg">Thoughtfully formulated skincare that brings together the power of nature and the precision of science.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Button href="#shop" variant="light">Explore Our Products</Button><Button href="#philosophy" variant="ghost">Discover Our Philosophy</Button></div>
          </div>
          <span className="scroll-cue absolute bottom-12 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs lg:flex" aria-hidden>Scroll<ChevronDown size={18} /></span>
        </Scene>
        {/* 02 Discovery */}
        <Scene side="right" flat={bg(1)} fallback={fb(FACE, false, true)}>
          <div className="max-w-md">
            <H>Every Formula <Light>Has a Purpose</Light></H>
            <p className="mt-6 text-lg font-semibold">{FACE.name}, {FACE.variants[0]}</p>
            <p className="mt-1 text-sm">{FACE.ingredients.map((i) => i.name).join(", ")}</p>
            <ul className="mt-6 hidden space-y-3 sm:block">{FACE.benefits.map((b) => <li key={b.title}><span className="font-semibold">{b.title}.</span> <span className="opacity-85">{b.text}</span></li>)}</ul>
            <p className="mt-4 text-sm sm:hidden">{FACE.benefits.map((b) => b.title).join(". ")}.</p>
          </div>
        </Scene>
        {/* 03 Ingredients */}
        <Scene tall="h-[360svh]" flat={bg(2)} fallback={fb(FACE)}>
          <div className="w-full max-w-sm">
            <h2 className="sr-only">Face Wash ingredients</h2>
            <AnimatePresence mode="wait"><motion.div key={ing.name} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.3 }}>
              <p className="text-[clamp(4rem,9vw,8.5rem)] font-light leading-none tracking-[-.05em]">{ing.amount}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{ing.name}</p>
              <p className="mt-4 leading-relaxed sm:text-lg">{ing.description}</p>
            </motion.div></AnimatePresence>
            <div className="mt-6 flex gap-2" role="group" aria-label="Ingredients">{FACE.ingredients.map((x, i) => <button type="button" key={x.name} aria-label={`About ${x.name}`} onClick={() => onIngredient(FACE, i)} className="grid min-h-11 flex-1 items-center"><span className={`block h-0.5 w-full transition-colors duration-500 ${i <= active ? "bg-ivory" : "bg-ivory/30"}`} /></button>)}</div>
          </div>
        </Scene>
        {/* 04 Transition */}
        <Scene tall="h-[170svh]" flat={bg(3)}><p className="pb-8 text-3xl font-light tracking-tight sm:text-6xl">From face <span className="block font-bold">to body</span></p></Scene>
        {/* 05 Body Wash */}
        <Scene tall="h-[230svh]" flat={bg(4)} fallback={fb(BODY)}>
          <div className="max-w-lg">
            <H>Beyond Cleansing. <Light>A Better Body Care Ritual.</Light></H>
            <p className="mt-4 max-w-md text-sm leading-relaxed sm:text-base">Explore our exfoliating body wash, thoughtfully formulated for your everyday body care routine.</p>
            <p className="mt-5 font-semibold">8% AHA-BHA-PHA Body Wash, {BODY.variants[0]}</p>
            <ul className="mt-3 flex max-w-md flex-wrap gap-x-5 gap-y-1">{BODY.ingredients.map((x, i) => <li key={x.name}><button type="button" onClick={() => onIngredient(BODY, i)} className="min-h-9 border-b border-ivory/50 text-sm hover:border-ivory">{x.name}{x.amount && ` ${x.amount}`}</button></li>)}</ul>
          </div>
        </Scene>
        {/* 06 Both */}
        <Scene tall="h-[210svh]" side="center" light flat={bg(5)} fallback={fb(FACE, true)}>
          <div className="flex w-full flex-col justify-between gap-5">
            <H>Your Everyday <Light>Skincare Essentials</Light></H>
            <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-4">{[FACE, BODY].map((p) => (
              <div key={p.id} className={`transition-opacity ${selected && selected !== p.id ? "opacity-60" : ""}`}>
                <button type="button" aria-pressed={selected === p.id} onClick={() => onSelect(p)} className="min-h-11 text-sm font-bold sm:text-base">{p.name}</button>
                <div className="mt-1"><Button href={`/product/${p.slug}`} variant="outline">Explore<span className="sr-only"> {p.name}</span></Button></div>
              </div>))}</div>
          </div>
        </Scene>
        {/* 07 Philosophy */}
        <Scene id="philosophy" flat={bg(6)}>
          <div className="max-w-xl">
            <H>Thoughtfully Formulated. <Light>Inspired by Nature.</Light></H>
            <p className="mt-4 max-w-md text-sm leading-relaxed sm:mt-6 sm:text-lg">Good skin is tended, not forced. We begin with a purpose, choose ingredients that serve it, and name them plainly on the label.</p>
            <div className="mt-8 flex items-center gap-5">
              <div className="lens relative size-24 shrink-0 overflow-hidden rounded-full sm:size-28"><Image src="/images/products/body-wash/bw-8.jpg" alt="" fill sizes="120px" className="object-cover" /><Image src="/images/products/face-wash/fw-3.jpg" alt="" fill sizes="120px" className="lens-b object-cover object-left" /></div>
              <Button href="/about" variant="ghost">Read Our Philosophy</Button>
            </div>
          </div>
        </Scene>
        {/* 08 Shop */}
        <section id="shop" data-scene className="relative min-h-svh text-forest" style={failed ? { background: bg(7) } : undefined}>
          <div data-copy className="wrap flex min-h-svh flex-col pb-24 pt-24">
            <div className="mx-auto max-w-3xl text-center"><H>Find Your Everyday <Light>Skincare Essential</Light></H></div>
            {failed && <div className="relative h-80"><FallbackPack p={FACE} both /></div>}
            <div className={`mt-[54svh] grid flex-1 gap-5 lg:mt-0 lg:items-center ${failed ? "!mt-6" : ""} lg:grid-cols-[19rem_1fr_19rem]`}>
              {[FACE, BODY].map((p, i) => (
                <article key={p.id} className={`rounded-3xl bg-ivory/90 p-6 backdrop-blur-sm lg:bg-transparent lg:p-0 lg:backdrop-blur-none ${i ? "lg:col-start-3" : "lg:col-start-1"}`}>
                  <h3 className="text-2xl font-bold leading-tight tracking-tight">{p.name}</h3><p className="mt-1 text-sm font-semibold">{p.variants[0]}</p><p className="mb-5 mt-3 text-sm leading-relaxed">{p.shortDescription}</p>
                  <div className="space-y-3"><Button href={`/product/${p.slug}`} variant="outline" className="w-full">Explore Product</Button><MarketplaceButtons product={p} compact /></div>
                </article>))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
