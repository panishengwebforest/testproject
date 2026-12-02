"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Rig } from "./keyframes";

type R = { rig: RefObject<Rig>; still: boolean; low: boolean };
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const GREEN = new THREE.Color("#7fb793"), PURPLE = new THREE.Color("#a98be0");

/** Full-screen studio backdrop: graded light plus slow water caustics. */
export function Backdrop({ rig, still }: R) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { g: { value: new THREE.Color() }, e: { value: new THREE.Color() }, t: { value: 0 }, a: { value: 1 }, c: { value: new THREE.Vector2() } },
    vertexShader: "varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }",
    fragmentShader: `varying vec2 u; uniform vec3 g,e; uniform float t,a; uniform vec2 c;
      float caus(vec2 p){ float v=0.; for(int i=0;i<3;i++){ float f=float(i); p+=vec2(sin(p.y*1.7+t*.25+f),cos(p.x*1.5-t*.2+f*2.)); v+=abs(sin(p.x+p.y+f)); } return pow(1.-v/3.,4.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
      void main(){ vec2 p=(u-c)*vec2(max(a,.75),1.); float d=length(p*vec2(.62,.78)-vec2(0.,.06));
        vec3 col=mix(g,e,smoothstep(0.,1.15,d));
        float horizon=smoothstep(-.35,-.9,u.y); col=mix(col,e,horizon*.35);
        col+=g*caus(p*2.2)*.16*(1.-smoothstep(.2,1.2,d));
        col+=(h(gl_FragCoord.xy)-.5)*.003;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ size }, dt) => {
    const k = rig.current, u = mat.uniforms;
    u.g.value.setRGB(k.gr, k.gg, k.gb); u.e.value.setRGB(k.er, k.eg, k.eb);
    u.a.value = size.width / size.height;
    u.c.value.set(u.a.value > 1 ? k.sx * 2 : 0, 0);
    if (!still) u.t.value += Math.min(dt, 0.05);
  });
  return <mesh material={mat} renderOrder={-10} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>;
}

/** Shallow water the products stand in, with ripples. */
export function Water({ rig, still }: R) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { g: { value: new THREE.Color() }, t: { value: 0 }, o: { value: 1 } },
    vertexShader: "varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 u; uniform vec3 g; uniform float t,o; void main(){ float d=length(u);
      float w=sin(d*46.-t*1.5+sin(atan(u.y,u.x)*3.)*.35); float l=smoothstep(.72,1.,w)*smoothstep(1.,.1,d)*smoothstep(.05,.2,d);
      gl_FragColor=vec4(mix(g,vec3(1.),.45),l*.3*o);
      #include <colorspace_fragment>
    }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => {
    const k = rig.current;
    mat.uniforms.g.value.setRGB(k.gr, k.gg, k.gb); mat.uniforms.o.value = k.floor;
    if (!still) mat.uniforms.t.value += Math.min(dt, 0.05);
  });
  return <mesh material={mat} rotation-x={-Math.PI / 2} position-y={-1.8}><planeGeometry args={[11, 11]} /></mesh>;
}

/** Water droplets. They drift, then get pulled into the swirl during the Face Wash to Body Wash transition. */
export function Droplets({ rig, still, low }: R) {
  const ref = useRef<THREE.InstancedMesh>(null), mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const n = low ? 22 : 46;
  const seeds = useMemo(() => { const r = seeded(19); return Array.from({ length: n }, () => ({ a: r() * 6.28, r: 1.15 + r() * 2.3, y: -1.6 + r() * 4, s: 0.014 + r() ** 3 * 0.075, v: 0.4 + r() })); }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []), t = useRef(0);
  useFrame((_, dt) => {
    const k = rig.current; if (!ref.current || !mat.current) return;
    if (!still) t.current += Math.min(dt, 0.05) * (0.1 + k.swirl * 0.9);
    seeds.forEach((d, i) => {
      const a = d.a + t.current * d.v, r = THREE.MathUtils.lerp(d.r, 1.25 + (d.r - 1.15) * 0.35, k.swirl);
      o.position.set(Math.cos(a) * r, d.y + Math.sin(t.current * 1.4 + d.a * 3) * (0.12 + k.swirl * 0.5), Math.sin(a) * r * 0.75 - 0.8 * (1 - k.swirl));
      o.scale.setScalar(d.s * (1 + k.swirl * 0.9)); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    mat.current.color.copy(GREEN).lerp(PURPLE, k.mix).lerp(WHITE, 0.55);
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[1, 20, 20]} /><meshPhysicalMaterial ref={mat} transparent opacity={0.36} roughness={0} clearcoat={1} envMapIntensity={2.2} /></instancedMesh>;
}
const WHITE = new THREE.Color("#ffffff");

/** Fine specks, the motif from inside the real gel. */
export function SpeckField({ rig, still, low }: R) {
  const ref = useRef<THREE.Points>(null), mat = useRef<THREE.PointsMaterial>(null), n = low ? 90 : 240;
  const pos = useMemo(() => { const r = seeded(77); return Float32Array.from({ length: n * 3 }, (_, i) => (r() - 0.5) * (i % 3 === 1 ? 6 : i % 3 === 2 ? 5 : 9)); }, [n]);
  useFrame((_, dt) => {
    if (ref.current && !still) ref.current.rotation.y += Math.min(dt, 0.05) * (0.025 + rig.current.swirl * 0.5);
    mat.current?.color.copy(GREEN).lerp(PURPLE, rig.current.mix);
  });
  return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><pointsMaterial ref={mat} size={0.03} transparent opacity={0.75} depthWrite={false} /></points>;
}

/** The liquid that swallows the Face Wash and releases the Body Wash. */
export function Liquid({ rig, still, low }: R) {
  const ref = useRef<THREE.Mesh>(null);
  const u = useMemo(() => ({ uT: { value: 0 }, uA: { value: 0.07 } }), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = "uniform float uT,uA;\nvec3 ph(vec3 p){return vec3(3.1*p.x+uT,4.2*p.y+1.3*uT,2.8*p.z+.8*uT);}\n" + s.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 grd=vec3(3.1,4.2,2.8)*cos(ph(position)); vec3 objectNormal=normalize(normal-uA*(grd-dot(grd,normal)*normal));")
        .replace("#include <begin_vertex>", "vec3 sn=sin(ph(position)); vec3 transformed=position+normal*uA*(sn.x+sn.y+sn.z);");
    };
    return m;
  }, [u]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => {
    const k = rig.current, m = ref.current; if (!m) return;
    m.visible = k.blob > 0.004;
    if (!still) u.uT.value += Math.min(dt, 0.05) * 1.4;
    u.uA.value = 0.05 + 0.05 * Math.sin(k.blob * Math.PI) + 0.02;
    m.scale.set(1.12 * k.blob, 2.35 * k.blob ** 1.2, 1.12 * k.blob);
    m.position.y = -1.6 * (1 - k.blob);
    mat.color.set("#3d8a5f").lerp(PURPLE, k.mix);
  });
  return <mesh ref={ref} material={mat}><icosahedronGeometry args={[1, low ? 24 : 48]} /></mesh>;
}

function leafGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 8, 20), p = g.attributes.position, col: number[] = [];
  const dark = new THREE.Color("#2d5a3d"), lit = new THREE.Color("#8fb58a"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), t = p.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * 0.42;
    p.setXYZ(i, x * 2 * w * 0.5, t, Math.abs(x) * w * 0.5 - t * t * 0.28);
    c.copy(dark).lerp(lit, Math.max(0, 1 - Math.abs(x) * 9) * 0.75 + t * 0.25);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function Branch({ flip, geo }: { flip: number; geo: THREE.BufferGeometry }) {
  const { curve, leaves } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([[3.9, -2.4, 0.4], [3.3, -0.8, 0.5], [3.0, 0.8, 0.2], [3.3, 2.4, -0.3]].map(([x, y, z]) => new THREE.Vector3(x * flip, y, z)));
    const leaves = Array.from({ length: 13 }, (_, i) => { const t = 0.08 + (i / 13) * 0.92, side = i % 2 ? 1 : -1; return { p: curve.getPoint(t), r: [0.25 - (i % 3) * 0.3, side * 0.5, side * 0.95] as [number, number, number], s: 1.25 - t * 0.55 }; });
    return { curve, leaves };
  }, [flip]);
  return (
    <group>
      <mesh><tubeGeometry args={[curve, 40, 0.022, 8]} /><meshStandardMaterial color="#3b5f43" roughness={0.7} /></mesh>
      {leaves.map((l, i) => <mesh key={i} geometry={geo} position={l.p} rotation={l.r} scale={l.s}><meshPhysicalMaterial vertexColors side={THREE.DoubleSide} roughness={0.45} clearcoat={0.25} /></mesh>)}
    </group>
  );
}
/** Botanical framing for the philosophy scene. */
export function Botanicals({ rig, still }: R) {
  const left = useRef<THREE.Group>(null), ref = useRef<THREE.Group>(null), geo = useMemo(leafGeometry, []), t = useRef(0);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame(({ size }, dt) => {
    const g = ref.current, k = rig.current; if (!g) return;
    g.visible = k.leaf > 0.01;
    if (!still) t.current += Math.min(dt, 0.05);
    const portrait = size.width < size.height;
    const spread = (portrait ? 0.62 : 1) + (1 - k.leaf) * 1.1;
    g.scale.set(spread, 1, 1);
    if (left.current) left.current.position.x = portrait ? 0 : -4.7;
    g.position.y = -(1 - k.leaf) * 1.4;
    g.rotation.z = Math.sin(t.current * 0.5) * 0.012;
  });
  return <group ref={ref}><Branch flip={1} geo={geo} /><group ref={left}><Branch flip={-1} geo={geo} /></group></group>;
}

/** Soft contact shadow under a product. */
export function GroundShadow({ place, rig }: { place: (k: Rig) => [number, number, number]; rig: RefObject<Rig> }) {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(6,14,10,.75)"); g.addColorStop(0.35, "rgba(6,14,10,.38)"); g.addColorStop(1, "rgba(6,14,10,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useLayoutEffect(() => () => tex.dispose(), [tex]);
  useFrame(() => { const m = ref.current; if (!m) return; const [x, z, o] = place(rig.current); m.position.set(x, -1.79, z); (m.material as THREE.MeshBasicMaterial).opacity = o * 0.85; });
  return <mesh ref={ref} rotation-x={-Math.PI / 2}><planeGeometry args={[2.9, 2.2]} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} /></mesh>;
}
