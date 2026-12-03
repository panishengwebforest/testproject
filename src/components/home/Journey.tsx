"use client";
import { products } from "@/lib/products";
import { PersistentProductScene } from "@/components/3d/PersistentProductScene";
import { Awaken, BeginRitual, Immersion, Roots, TheLabel, ThePair, TheScience, TheShift } from "@/components/storytelling/Chapters";

const face = products.find((p) => p.shape === "face-wash")!, body = products.find((p) => p.shape === "body-wash")!;

/**
 * THE RITUAL. One persistent 3D stage behind eight chapters. Section order here must match
 * CHAPTERS in lib/scene-config.ts (each section declares its chapter id).
 */
export function Journey() {
  const p = { face, body };
  return (
    <PersistentProductScene face={face} body={body}>
      <Awaken {...p} />
      <TheLabel {...p} />
      <TheScience {...p} />
      <TheShift />
      <Immersion {...p} />
      <ThePair {...p} />
      <Roots {...p} />
      <BeginRitual {...p} />
    </PersistentProductScene>
  );
}
