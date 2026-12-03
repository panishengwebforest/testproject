"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment as Reflections, Lightformer } from "@react-three/drei";
import { FLOOR_Y, PLINTH_H, TIERS, type Rig } from "@/lib/scene-config";
import { useProductScene, useSceneStore } from "@/hooks/useProductScene";
import { surfaceNoise } from "./bottleKit";

/** Shared inputs for every environment layer: the rig (read per frame) and device settings. */
export function useEnv() {
  const store = useSceneStore();
  const still = useProductScene((s) => s.still), tier = useProductScene((s) => s.tier);
  return { store, rig: store.rig, still, tier, cfg: TIERS[tier] };
}
export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** Rig colours are CSS strings tweened by GSAP; parse only when they change. */
const lastStyle = new WeakMap<THREE.Color, string>();
export function setColor(c: THREE.Color, style: string) {
  if (lastStyle.get(c) === style) return c;
  lastStyle.set(c, style); return c.setStyle(style);
}
const clampDt = (dt: number) => Math.min(dt, 0.05);

// ─────────────────────────────────────────────────────────────────────────────
// Reflections: a procedural studio (no network HDRI), baked once.
// ─────────────────────────────────────────────────────────────────────────────
function StudioReflections() {
  const { cfg } = useEnv();
  return (
    <Reflections resolution={cfg.envResolution} frames={1}>
      <color attach="background" args={["#3e3a35"]} />
      {/* Large warm softbox, front-left: the main window of golden light. */}
      <Lightformer form="rect" intensity={3.2} color="#fff1dc" position={[-4.5, 2, 4]} rotation-y={Math.PI / 4} scale={[3.2, 7, 1]} />
      {/* Narrow strip, right: draws the crisp vertical highlight down the bottles. */}
      <Lightformer form="rect" intensity={4.2} color="#ffffff" position={[4, 1, 2.5]} rotation-y={-Math.PI / 2.6} scale={[0.5, 8, 1]} />
      {/* Overhead panel and a low warm bounce from the floor. */}
      <Lightformer form="rect" intensity={1.6} color="#fff8ee" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[6, 4, 1]} />
      <Lightformer form="rect" intensity={0.7} color="#e9c592" position={[0, -3, 2]} rotation-x={-Math.PI / 2} scale={[8, 3, 1]} />
      {/* Two rear rims so edges catch light even with the camera behind the product. */}
      <Lightformer form="rect" intensity={2} color="#ffe2b4" position={[-3, 1, -5]} scale={[1.2, 6, 1]} />
      <Lightformer form="rect" intensity={1.4} color="#dce6ff" position={[3.5, 1, -5]} scale={[1.2, 6, 1]} />
    </Reflections>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Floor: caustic light, a warm pool under the product and the droplet ripple.
// The canvas is transparent; the "floor" colour itself is the CSS backdrop.
// ─────────────────────────────────────────────────────────────────────────────
export const droplet = { impact: -100, x: 0.95, z: 1.1 };

function CausticFloor() {
  const { rig } = useEnv();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uO: { value: 1 }, uR: { value: -100 }, uD: { value: new THREE.Vector2(droplet.x, droplet.z) }, uY: { value: 0 } },
    vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: `varying vec3 w; uniform float uT,uO,uR,uY; uniform vec3 uC; uniform vec2 uD;
      float caus(vec2 p, float t){ float v=0.; vec2 q=p; for(int i=0;i<4;i++){ float f=float(i); q+=vec2(sin(q.y*1.3+t*.32+f*1.7),cos(q.x*1.1-t*.27+f*2.3))*.55; v+=1./(1.+abs(sin(q.x+q.y+f))*8.); } return v*.25; }
      void main(){
        vec2 p=w.xz; float d=length(p*vec2(1.,1.35));
        float pool=exp(-d*d*.16);
        float c=pow(caus(p*1.15,uT),2.4)*3.2;
        // Droplet ripple: concentric rings travelling out from the impact point, decaying.
        float age=uT-uR; vec2 rp=p-uD; float rd=length(rp);
        float ring=0.; if(age>0.&&age<3.2){ float front=age*1.25; ring=sin((rd-front)*22.)*exp(-pow((rd-front)*3.2,2.))*(1.-age/3.2); ring=max(ring,0.); c+=ring*1.4*exp(-rd*.6); }
        float a=(pool*.16 + c*.12*pool + ring*.25)*uO;
        gl_FragColor=vec4(uC*(0.95+c*.4), a*smoothstep(14.,4.,d));
        #include <colorspace_fragment>
      }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    const k = rig, u = mat.uniforms;
    u.uT.value = floor.clock;
    u.uO.value = k.floor; u.uR.value = droplet.impact;
    setColor(u.uC.value, k.key);
  });
  return <mesh material={mat} rotation-x={-Math.PI / 2} position-y={FLOOR_Y + 0.002} renderOrder={-1}><planeGeometry args={[40, 40]} /></mesh>;
}

/** Transparent floor that only shows the key light's (golden-hour) cast shadow. */
function ShadowFloor() {
  const { rig } = useEnv();
  const mat = useRef<THREE.ShadowMaterial>(null);
  useFrame(() => { if (mat.current) mat.current.opacity = 0.2 * rig.floor; });
  return <mesh rotation-x={-Math.PI / 2} position-y={FLOOR_Y} receiveShadow><planeGeometry args={[40, 40]} /><shadowMaterial ref={mat} transparent color="#3b2a16" opacity={0.2} depthWrite={false} /></mesh>;
}

let blobTex: THREE.CanvasTexture | null = null;
const getBlob = () => {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(28,20,10,.9)"); g.addColorStop(0.22, "rgba(28,20,10,.55)"); g.addColorStop(0.55, "rgba(28,20,10,.14)"); g.addColorStop(1, "rgba(28,20,10,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  blobTex = new THREE.CanvasTexture(c); return blobTex;
};
/** Baked-looking contact occlusion directly under a product. */
export function ContactBlob({ place, size = 1.6 }: { place: (k: Rig, portrait: boolean) => [number, number, number, number]; size?: number }) {
  const { rig } = useEnv();
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ size: s }) => {
    const m = ref.current; if (!m) return;
    const [x, y, z, o] = place(rig, s.width < s.height);
    m.position.set(x, y + 0.004, z); (m.material as THREE.MeshBasicMaterial).opacity = o * 0.8; m.visible = o > 0.01;
  });
  return <mesh ref={ref} rotation-x={-Math.PI / 2} renderOrder={0}><planeGeometry args={[size, size]} /><meshBasicMaterial map={getBlob()} transparent depthWrite={false} toneMapped={false} /></mesh>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero droplet: falls, vanishes on impact and sends a ripple through the caustics.
// ─────────────────────────────────────────────────────────────────────────────
/** One clock for the floor shader and the droplet, so the ripple starts exactly on impact. */
const floor = { clock: 0 };
function FloorClock() {
  const { still } = useEnv();
  useFrame((_, dt) => { if (!still) floor.clock += clampDt(dt); });
  return null;
}
function Droplet() {
  const { rig, still, store } = useEnv();
  const ref = useRef<THREE.Mesh>(null), t = useRef(-1.5);
  const CYCLE = 7.5, FALL = 1.05, H = 5.2;
  useFrame((_, raw) => {
    const m = ref.current; if (!m) return;
    const on = rig.drop > 0.5 && store.input.intro > 0.95 && !still;
    if (!on) { m.visible = false; t.current = -1.5; return; }
    const before = t.current;
    t.current += clampDt(raw);
    if (t.current > CYCLE) t.current -= CYCLE;
    if (before < FALL && t.current >= FALL) droplet.impact = floor.clock; // touched the floor
    const p = t.current / FALL;
    m.visible = p >= 0 && p < 1;
    if (m.visible) {
      m.position.set(droplet.x, FLOOR_Y + H * (1 - p * p), droplet.z);
      m.scale.set(0.05, 0.05 * (1 + p * 0.6), 0.05); // stretches as it accelerates
    }
  });
  return <mesh ref={ref} visible={false}><sphereGeometry args={[1, 24, 24]} /><meshPhysicalMaterial color="#ffffff" roughness={0} transparent opacity={0.6} clearcoat={1} envMapIntensity={3} /></mesh>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Motes: dust / pollen / the vortex, one GPU point cloud with fake depth of field.
// ─────────────────────────────────────────────────────────────────────────────
export const moteShader = {
  vertex: `attribute vec4 aSeed; uniform float uT,uPhase,uSwirl,uPx,uFocus,uSize,uRise,uMax; varying float vA; varying float vB;
    void main(){
      vec3 p=position;
      p.x+=sin(uT*.13*aSeed.y+aSeed.z*6.283)*.35; p.z+=cos(uT*.11*aSeed.y+aSeed.z*4.)*.3;
      p.y=-2.6+mod(p.y+2.6+uT*(.035+uRise)*aSeed.y,8.4);
      // Vortex: pull into a funnel around the product axis and spin, faster near the centre.
      float r=length(p.xz), th=atan(p.z,p.x), rf=(.55+(p.y+2.2)*.34)*(.55+aSeed.x*.9);
      float r2=mix(r,rf,uSwirl*.92); th+=uPhase*(1.1/(.35+r2));
      p.xz=mix(p.xz,vec2(cos(th),sin(th))*r2,smoothstep(0.,.35,uSwirl));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float blur=clamp(abs(-mv.z-uFocus)*.22,0.,1.);
      vB=blur; vA=(.35+.65*aSeed.w)/(1.+blur*2.6);
      // Bokeh growth is capped: big soft sprites are the main fill-rate cost on weak GPUs.
      gl_PointSize=min(uSize*(.5+aSeed.x)*uPx*(1.+blur*1.7)*(10./-mv.z),uMax*uPx);
      gl_Position=projectionMatrix*mv;
    }`,
  fragment: `uniform vec3 uC; uniform float uO; varying float vA; varying float vB;
    void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      float core=1.-smoothstep(.15+vB*.35,1.,d); float ring=smoothstep(.62,.9,d)*(1.-smoothstep(.9,1.,d))*vB*.45;
      gl_FragColor=vec4(uC,(core*(1.-vB*.5)+ring)*vA*uO);
      #include <colorspace_fragment>
    }`,
};
export function moteMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPhase: { value: 0 }, uSwirl: { value: 0 }, uPx: { value: 1 }, uFocus: { value: 10 }, uSize: { value: 3 }, uRise: { value: 0 }, uMax: { value: 26 }, uC: { value: new THREE.Color() }, uO: { value: 1 } },
    vertexShader: moteShader.vertex, fragmentShader: moteShader.fragment,
  });
}
/** Accumulated vortex angle, shared so dissolve particles and motes spin together. */
export const vortex = { phase: 0 };

function Motes() {
  const { rig, still, cfg } = useEnv();
  const quality = useProductScene((s) => s.quality);
  const n = cfg.particles;
  const geo = useMemo(() => {
    const r = seeded(77), g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([(r() - 0.5) * 15, -2.6 + r() * 8.4, -7 + r() * 11], i * 3);
      seed.set([r() ** 2, 0.4 + r(), r(), r()], i * 4);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    return g;
  }, [n]);
  const mat = useMemo(moteMaterial, []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  // Lowest quality draws half the motes, with smaller sprites.
  useEffect(() => { geo.setDrawRange(0, quality === 0 ? Math.round(n * 0.5) : n); mat.uniforms.uMax.value = quality === 0 ? 16 : 26; }, [geo, mat, n, quality]);
  useFrame(({ camera, gl }, raw) => {
    const dt = clampDt(raw), k = rig, u = mat.uniforms;
    if (!still) { u.uT.value += dt; vortex.phase += dt * (0.25 + k.swirl * 2.6) * k.swirl; }
    u.uPhase.value = vortex.phase; u.uSwirl.value = k.swirl; u.uPx.value = gl.getPixelRatio();
    u.uFocus.value = camera.position.length(); u.uRise.value = k.pollen * 0.12;
    u.uO.value = Math.min(1, k.dust + k.pollen * 0.6 + k.swirl);
    u.uSize.value = 2.6 + k.pollen * 0.9 + k.swirl * 0.8;
    setColor(u.uC.value, k.mote);
  });
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Lavender petals (Immersion): instanced, tumbling diagonally across the frame.
// ─────────────────────────────────────────────────────────────────────────────
function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 6, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.5;
    p.setXYZ(i, x * w * 2 * 0.5, t - 0.5, -(x * x) * 0.5 - t * t * 0.12);
  }
  g.computeVertexNormals(); return g;
}
function Petals() {
  const { rig, still, cfg } = useEnv();
  const ref = useRef<THREE.InstancedMesh>(null), mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const n = cfg.petals, geo = useMemo(petalGeometry, []), o = useMemo(() => new THREE.Object3D(), []), t = useRef(0);
  const seeds = useMemo(() => { const r = seeded(31); return Array.from({ length: n }, () => ({ x: (r() - 0.5) * 12, y: r() * 9, z: -4 + r() * 7, s: 0.07 + r() * 0.09, v: 0.25 + r() * 0.35, a: r() * 6.28, w: 0.6 + r() })); }, [n]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, raw) => {
    const m = ref.current, k = rig; if (!m || !mat.current) return;
    m.visible = k.petals > 0.01; if (!m.visible) return;
    if (!still) t.current += clampDt(raw);
    seeds.forEach((d, i) => {
      const y = 5 - ((d.y + t.current * d.v) % 9);
      o.position.set(d.x + Math.sin(t.current * 0.4 * d.w + d.a) * 0.6 - (5 - y) * 0.35, y - 1.5, d.z);
      o.rotation.set(t.current * 0.6 * d.w + d.a, t.current * 0.4 + d.a * 2, Math.sin(t.current * d.w + d.a) * 0.8);
      o.scale.setScalar(d.s * k.petals); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false} visible={false}>
      <meshPhysicalMaterial ref={mat} color="#cdb8f0" roughness={0.55} sheen={1} sheenColor="#f3eaff" sheenRoughness={0.4} side={THREE.DoubleSide} transmission={0} emissive="#3a2463" emissiveIntensity={0.25} />
    </instancedMesh>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Roots: botanical sprigs swaying in procedural wind, framing the products.
// ─────────────────────────────────────────────────────────────────────────────
function leafGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 14), p = g.attributes.position, col: number[] = [];
  const dark = new THREE.Color("#2f4a33"), lit = new THREE.Color("#8fa58a"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(t, 0.75)) * 0.2;
    p.setXYZ(i, x * w, t, Math.abs(x) * w * 0.35 - t * t * 0.08);
    c.copy(dark).lerp(lit, Math.max(0, 1 - Math.abs(x) * 6) * 0.5 + t * 0.35);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
interface Sprig { base: [number, number, number]; tip: [number, number, number]; bend: number; leaves: number }
/**
 * Sprig layout for Roots. The products sit right of centre with the quote on the left, so the
 * botanicals frame the products from behind and the foreground corners, never crossing the copy.
 */
const SPRIGS: Sprig[] = [
  { base: [3.6, -2, -3.5], tip: [2.7, 3.3, -3.0], bend: -0.6, leaves: 9 }, // behind, right of the pair
  { base: [-2.7, -2, -4.6], tip: [-2.0, 2.9, -4.2], bend: 0.5, leaves: 8 }, // behind, between copy and pair
  { base: [6.2, -2, -8.5], tip: [4.9, 3.9, -7.8], bend: -0.8, leaves: 8 }, // far back right (fogged)
  { base: [-4.6, -2, -9.5], tip: [-3.7, 3.6, -9.0], bend: 0.6, leaves: 7 }, // far back centre (fogged)
  { base: [-5.4, -2, 2.6], tip: [-3.8, 0.1, 2.9], bend: 0.6, leaves: 6 }, // foreground, low left, under the copy
  { base: [3.6, -2, 3.2], tip: [2.5, 1.6, 3.7], bend: -0.7, leaves: 7 }, // foreground right edge
];
function Leaves() {
  const { rig, still, cfg } = useEnv();
  const group = useRef<THREE.Group>(null), inst = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(leafGeometry, []);
  const u = useMemo(() => ({ uT: { value: 0 }, uW: { value: 1 } }), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = "uniform float uT,uW;\n" + s.vertexShader.replace("#include <begin_vertex>",
        `#include <begin_vertex>
        vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]); float ph=ip.x*.7+ip.y*1.3+ip.z*.4;
        float gust=.55+.45*sin(uT*.35+ip.x*.2);
        transformed.z+=sin(uT*1.6+ph)*.09*uv.y*uv.y*uW*gust; transformed.x+=cos(uT*1.1+ph)*.04*uv.y*uW*gust;`);
    };
    return m;
  }, [u]);
  const { stems, mats } = useMemo(() => {
    const stems: THREE.TubeGeometry[] = [], mats: THREE.Matrix4[] = [], o = new THREE.Object3D();
    const budget = cfg.leaves * 3;
    SPRIGS.forEach((s) => {
      const a = new THREE.Vector3(...s.base), b = new THREE.Vector3(...s.tip);
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(s.bend, 0, 0));
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      stems.push(new THREE.TubeGeometry(curve, 24, 0.022, 5));
      for (let i = 0; i < s.leaves && mats.length < budget; i++) {
        const t = 0.25 + (i / s.leaves) * 0.75, side = i % 2 ? 1 : -1, p = curve.getPoint(t), tan = curve.getTangent(t);
        o.position.copy(p);
        o.rotation.set(0.3 * side, Math.atan2(tan.x, tan.z) + side * 0.4, side * (0.9 + 0.3 * Math.sin(i * 2.3)) - Math.atan2(tan.x, tan.y) * 0.5);
        o.scale.setScalar(0.85 + (1 - t) * 0.6);
        o.updateMatrix(); mats.push(o.matrix.clone());
      }
    });
    return { stems, mats };
  }, [cfg.leaves]);
  useLayoutEffect(() => {
    const m = inst.current; if (!m) return;
    mats.forEach((x, i) => m.setMatrixAt(i, x)); m.count = mats.length; m.instanceMatrix.needsUpdate = true;
  }, [mats]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); stems.forEach((s) => s.dispose()); }, [geo, mat, stems]);
  useFrame(({ size }, raw) => {
    const g = group.current, k = rig; if (!g) return;
    g.visible = k.leaves > 0.01; if (!g.visible) return;
    if (!still) u.uT.value += clampDt(raw);
    const portrait = size.width < size.height;
    g.scale.set(portrait ? 0.62 : 1, 0.4 + 0.6 * k.leaves, 1);
    g.position.y = -(1 - k.leaves) * 0.8;
  });
  return (
    <group ref={group} visible={false}>
      {stems.map((s, i) => <mesh key={i} geometry={s}><meshStandardMaterial color="#3d5440" roughness={0.8} /></mesh>)}
      <instancedMesh ref={inst} args={[geo, mat, mats.length]} frustumCulled={false} castShadow />
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Light shafts: cheap additive planes, golden, slowly breathing.
// ─────────────────────────────────────────────────────────────────────────────
function LightShafts() {
  const { rig, still } = useEnv();
  // Premultiplied "screen-like" add on a transparent canvas: rgb adds light, alpha only slightly
  // veils what is behind, so the beams brighten the CSS backdrop instead of painting over it.
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uO: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float uT,uO; uniform vec3 uC;
      void main(){ float x=(v.x-.5)*2.; float beam=exp(-x*x*3.2)*(.75+.25*sin(v.y*9.+uT*.6+x*3.));
        float i=beam*smoothstep(0.,.55,v.y)*smoothstep(1.,.7,v.y)*uO;
        gl_FragColor=vec4(uC*i, i*.35);
      }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, raw) => {
    const u = mat.uniforms; if (!still) u.uT.value += clampDt(raw);
    u.uO.value = rig.shafts * 0.16; setColor(u.uC.value, rig.key);
    if (ref.current) ref.current.visible = rig.shafts > 0.01;
  });
  return (
    <group ref={ref} position={[2.4, 2.2, -4.5]} rotation-z={0.42}>
      {[[-1.8, 2.2, 0], [0, 3.2, 0.4], [1.6, 1.6, -0.6], [3.1, 2.6, 0.2]].map(([x, w, z], i) => (
        <mesh key={i} material={mat} position={[x, 0, z]} rotation-y={i * 0.25}><planeGeometry args={[w, 16]} /></mesh>
      ))}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Plinth: travertine pedestal that rises and lifts the pair.
// ─────────────────────────────────────────────────────────────────────────────
function Plinth() {
  const { rig, tier } = useEnv();
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    // Low travertine drum: crisp chamfered top edge, a hairline reveal near the base.
    const g = new THREE.LatheGeometry([
      [0.001, 0], [1.9, 0], [1.92, 0.01], [1.92, 0.05], [1.9, 0.065], [1.92, 0.08], [1.92, 0.955], [1.9, 0.99], [1.86, 1], [0.001, 1],
    ].map(([r, y]) => new THREE.Vector2(r, y)), tier === "mobile" ? 72 : 160);
    // Vertical tonal gradient (baked occlusion): darker at the foot, lightest at the top edge.
    const p = g.attributes.position, col: number[] = [], lo = new THREE.Color("#a9a293"), hi = new THREE.Color("#f7f4ee"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); c.copy(lo).lerp(hi, Math.pow(y, 0.6)); if (y > 0.99) c.copy(hi); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [tier]);
  const mat = useMemo(() => {
    const n = surfaceNoise();
    return new THREE.MeshPhysicalMaterial({ vertexColors: true, color: "#ece8e1", roughness: 0.7, roughnessMap: n, bumpMap: n, bumpScale: 0.6, clearcoat: 0.18, clearcoatRoughness: 0.45, sheen: 0.25, sheenColor: new THREE.Color("#fff3e0") });
  }, []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame(({ size }) => {
    const g = ref.current, k = rig; if (!g) return;
    g.visible = k.plinth > 0.01;
    const portrait = size.width < size.height;
    g.scale.set(portrait ? 0.8 : 1, Math.max(0.001, PLINTH_H * k.plinth), portrait ? 0.8 : 1);
    g.position.y = FLOOR_Y;
  });
  return <group ref={ref} visible={false}><mesh geometry={geo} material={mat} castShadow receiveShadow /></group>;
}

/**
 * Everything around the products. The canvas is transparent: the colour grade and the floor
 * tone live in the CSS backdrop behind it (see StageBackdrop), so HTML can sit between them.
 */
export function SceneEnvironment() {
  return (
    <>
      <StudioReflections />
      <FloorClock />
      <CausticFloor />
      <ShadowFloor />
      <Droplet />
      <Motes />
      <Petals />
      <Leaves />
      <LightShafts />
      <Plinth />
    </>
  );
}
