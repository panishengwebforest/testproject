import * as THREE from "three";

/**
 * @react-three/fiber 9.8 still constructs THREE.Clock internally, which three r18x reports as
 * deprecated on every canvas mount. That message is upstream noise, not an app problem, so it is
 * dropped here; every other three.js log, warning and error is forwarded unchanged.
 * Remove this once fiber switches to THREE.Timer.
 */
const IGNORED = ["THREE.Clock: This module has been deprecated"];
const g = globalThis as { __hhThreeConsole?: boolean };
if (!g.__hhThreeConsole) {
  g.__hhThreeConsole = true;
  THREE.setConsoleFunction((type: string, message: string, ...params: unknown[]) => {
    if (IGNORED.some((m) => message.startsWith(m))) return;
    const fn = (console as unknown as Record<string, (...a: unknown[]) => void>)[type] ?? console.log;
    fn(message, ...params);
  });
}
export {};
