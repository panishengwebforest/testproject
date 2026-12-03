"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Product } from "@/types/product";
import { gsap, reducedMotion, ScrollTrigger } from "@/lib/gsap";
import { CHAPTER_INDEX, CHAPTERS, detectTier } from "@/lib/scene-config";
import { createSceneStore, SceneContext, useProductScene, useSceneStore, type SceneStore } from "@/hooks/useProductScene";
import { Preloader } from "@/components/common/Preloader";
import { hasWebGL } from "./Product3DViewer";
import { SceneBoundary } from "./ProductModel";
import { ScrollSceneController } from "./ScrollSceneController";

// The canvas bundle (three, fiber, drei, postprocessing) is split out and never server-rendered.
const ProductCanvas = dynamic(() => import("./ProductCanvas"), { ssr: false });

/**
 * Homepage 3D story shell. ONE sticky full-viewport stage, layered back to front:
 *   1. CSS backdrop (colour grade written by the timeline)
 *   2. the giant hero headline, so the bottle can stand in front of it
 *   3. the transparent WebGL canvas
 *   4. grain + vignette
 * The storytelling sections scroll over the stage with pointer-events: none except on their
 * links and buttons, so drags still reach the products and the page scrolls natively.
 */
export function PersistentProductScene({ face, body, children }: { face: Product; body: Product; children: ReactNode }) {
  const [store] = useState(createSceneStore);
  return <SceneContext.Provider value={store}><Shell store={store} face={face} body={body}>{children}</Shell></SceneContext.Provider>;
}

function Shell({ store, face, body, children }: { store: SceneStore; face: Product; body: Product; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const status = useProductScene((s) => s.status);

  useEffect(() => {
    store.set({ still: reducedMotion(), tier: detectTier(), status: hasWebGL() ? "on" : "failed" });
    const onResize = () => store.set({ tier: detectTier() });
    addEventListener("resize", onResize); addEventListener("orientationchange", onResize);
    // Opt-in diagnostics for QA scripts: /?debug3d exposes read-only scene internals.
    const w = window as { __hh3d?: unknown };
    if (new URLSearchParams(location.search).has("debug3d")) w.__hh3d = { state: () => store.get(), setQuality: (q: 0 | 1 | 2) => store.set({ quality: q }), rig: store.rig, input: store.input, scroll: store.scroll, triggers: () => ScrollTrigger.getAll().length };
    return () => { removeEventListener("resize", onResize); removeEventListener("orientationchange", onResize); delete w.__hh3d; };
  }, [store]);

  const onLost = useCallback(() => store.set({ status: "failed" }), [store]);
  const onReady = useCallback(() => store.set({ status: "ready" }), [store]);
  // Called by the preloader as it lifts: the bottle rises into the light.
  const onRevealed = useCallback(() => {
    if (store.get().still) store.input.intro = 1;
    else gsap.to(store.input, { intro: 1, duration: 2.6, ease: "silk" });
  }, [store]);
  useEffect(() => () => { gsap.killTweensOf(store.input); }, [store]);

  const onSelectProduct = useCallback((p: Product) => {
    const { activeScene, selected } = store.get();
    if (activeScene === CHAPTER_INDEX.begin) router.push(`/product/${p.slug}`);
    else if (activeScene === CHAPTER_INDEX.pair) store.set({ selected: selected === p.id ? null : p.id });
  }, [store, router]);

  const failed = status === "failed";
  return (
    <div ref={root} className="journey relative -mt-18" data-state={status}>
      {!failed && (
        <div ref={stage} className="hh-stage sticky top-0 z-0 h-svh overflow-hidden" role="group" aria-label="Interactive 3D HARMELY HARVEST products">
          <div className="stage-bg" aria-hidden />
          <HeroTitle />
          {status !== "load" && (
            <div className="absolute inset-0 z-2">
              <SceneBoundary fallback={null} onError={onLost}>
                <ProductCanvas store={store} face={face} body={body} onSelectProduct={onSelectProduct} onReady={onReady} onLost={onLost} />
              </SceneBoundary>
            </div>
          )}
          <div className="stage-fx" aria-hidden />
          <ChapterIndicator />
        </div>
      )}
      {failed && <h1 id="awaken-title" className="sr-only">Skin, Harvested. HARMELY HARVEST skincare</h1>}
      <div className={`story relative z-10 ${failed ? "" : "pointer-events-none -mt-[100svh]"}`}>{children}</div>
      <IngredientPanel face={face} body={body} />
      <ScrollSceneController root={root} stage={stage} />
      <Preloader ready={status === "ready" || failed} onRevealed={onRevealed} />
    </div>
  );
}

/**
 * Chapter 01 headline. It lives BEHIND the transparent canvas, so the bottle stands in front of
 * the type. Its reveal is driven with the Awaken section's copy (data-for="awaken").
 */
function HeroTitle() {
  return (
    <div className="hero-title pointer-events-none absolute inset-x-0 top-[17svh] z-1 text-center lg:top-[13svh]">
      <p className="eyebrow mb-5 opacity-70" data-split data-for="awaken">Chapter 01 · Awaken</p>
      <h1 id="awaken-title" className="font-display text-[clamp(4.6rem,15vw,15.5rem)] font-light leading-[0.84] tracking-[-0.035em] text-forest">
        <span className="block" data-split data-for="awaken">Skin,</span>
        <span className="block italic" data-split data-for="awaken">Harvested.</span>
      </h1>
    </div>
  );
}

/** 01 / 08 with a thin vertical progress line. Updates on chapter change only. */
function ChapterIndicator() {
  const i = useProductScene((s) => s.activeScene), ready = useProductScene((s) => s.status === "ready");
  const c = CHAPTERS[i];
  return (
    <div className={`chapter-ind ${ready ? "is-on" : ""}`} aria-hidden>
      <span className="chapter-num"><span className="key-num" key={c.no}>{c.no}</span><span className="opacity-50"> / {CHAPTERS[CHAPTERS.length - 1].no}</span></span>
      <span className="chapter-track"><span className="chapter-fill" /></span>
      <span className="chapter-name">{c.name}</span>
    </div>
  );
}

/** Refined side panel with an ingredient's details, opened from a hotspot or an ingredient card. */
function IngredientPanel({ face, body }: { face: Product; body: Product }) {
  const store = useSceneStore();
  const note = useProductScene((s) => s.note);
  const p = note && (note.productId === face.id ? face : body), item = p && note ? p.ingredients[note.index] : null;
  const close = useRef<HTMLButtonElement>(null), last = useRef<Element | null>(null);
  const open = !!item;
  useEffect(() => {
    if (!open) { (last.current as HTMLElement | null)?.focus?.(); return; }
    last.current = document.activeElement; close.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") store.set({ note: null }); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [open, store]);
  const idx = note ? note.index : 0;
  return (
    <div className={`panel-wrap ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <button type="button" tabIndex={-1} className="panel-scrim" aria-label="Close" onClick={() => store.set({ note: null })} />
      <aside className="panel" role="dialog" aria-modal="false" aria-label={item ? `${item.name} details` : "Ingredient details"}>
        {item && p && (
          <>
            <div className="flex items-center justify-between">
              <span className="eyebrow">Ingredient {String(idx + 1).padStart(2, "0")} / {String(p.ingredients.length).padStart(2, "0")}</span>
              <button ref={close} type="button" className="link-u text-sm" onClick={() => store.set({ note: null })}>Close</button>
            </div>
            <p className="mt-14 font-display text-[5.5rem] font-light leading-none tracking-tight">{item.amount ?? "·"}</p>
            <h3 className="mt-3 font-display text-4xl leading-tight">{item.name}</h3>
            <p className="eyebrow mt-3 opacity-70">{item.family} · {p.name}</p>
            <hr className="hairline my-8" />
            <p className="text-lg leading-relaxed">{item.description}</p>
            <p className="mt-4 leading-relaxed opacity-80">{item.role}</p>
            <div className="mt-auto flex items-center gap-4 pt-10">
              <button type="button" className="link-u text-sm" onClick={() => store.set({ note: { productId: p.id, index: (idx + 1) % p.ingredients.length } })}>Next ingredient</button>
              <Link href={`/product/${p.slug}`} className="link-u text-sm">View product</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
