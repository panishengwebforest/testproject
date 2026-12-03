/**
 * Tiny event bus for the custom cursor. Anything (including the WebGL scene, which has no DOM
 * element to hover) can ask the cursor to show a label such as "Drag" or "View".
 */
export const CURSOR_EVENT = "hh:cursor";
export function setCursor(label: string | null) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<string | null>(CURSOR_EVENT, { detail: label }));
}
