/** One 3D picture: turn with one finger, zoom with two. Draws only when something changes. */

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { t } from '@/i18n';

export interface Tag {
  p: [number, number, number];
  text: string;
  color?: string;
}
interface Props {
  object: THREE.Object3D;
  tags?: Tag[];
  /** the camera is set anew when this changes */
  fit: string;
  /** where the camera looks from */
  from?: [number, number, number];
  height?: number;
  label: string;
  /** tapped part: `userData.pick` of the mesh */
  onPick?: (id: number) => void;
}

export function disposeAll(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of [m.material].flat()) mat?.dispose();
  });
}

export function Scene3D({ object, tags = [], fit, from = [0.55, 0.4, 1], height = 340, label, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const view = useRef<{ scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; draw: () => void } | null>(null);
  const now = useRef({ tags, onPick });
  now.current = { tags, onPick };
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const el = box.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setBroken(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.prepend(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 1000);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8090a0, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(3, 6, 5);
    scene.add(sun);
    const controls = new OrbitControls(camera, renderer.domElement);
    // one finger up or down scrolls the page, sideways it turns the object (then in every direction); two fingers zoom
    renderer.domElement.style.touchAction = 'pan-y';
    const v = new THREE.Vector3();
    let asked = 0;
    const paint = () => {
      asked = 0;
      renderer.render(scene, camera);
      const { clientWidth: w, clientHeight: h } = el;
      [...layer.current!.children].forEach((c, i) => {
        const tag = now.current.tags[i];
        if (!tag) return;
        v.set(...tag.p).project(camera);
        (c as HTMLElement).style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      });
    };
    const draw = () => {
      asked ||= requestAnimationFrame(paint);
    };
    controls.addEventListener('change', draw);
    const size = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      draw();
    });
    size.observe(el);
    let down: [number, number] = [0, 0];
    const press = (e: PointerEvent) => (down = [e.clientX, e.clientY]);
    const release = (e: PointerEvent) => {
      if (!now.current.onPick || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
      const r = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const hit = ray.intersectObjects(scene.children, true).find((h) => typeof h.object.userData.pick === 'number');
      if (hit) now.current.onPick(hit.object.userData.pick as number);
    };
    renderer.domElement.addEventListener('pointerdown', press);
    renderer.domElement.addEventListener('pointerup', release);
    view.current = { scene, camera, controls, draw };
    return () => {
      cancelAnimationFrame(asked);
      size.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.scene.add(object);
    v.draw();
    return () => {
      v.scene.remove(object);
      disposeAll(object);
    };
  }, [object]);
  useEffect(() => {
    view.current?.draw();
  });

  const home = () => {
    const v = view.current;
    if (!v) return;
    const b = new THREE.Box3().setFromObject(object);
    const c = b.getCenter(new THREE.Vector3());
    const size = b.getSize(new THREE.Vector3()).length();
    const el = box.current!;
    v.camera.aspect = Math.max(0.2, el.clientWidth / Math.max(1, el.clientHeight));
    v.camera.near = size / 100;
    v.camera.far = size * 40;
    v.camera.updateProjectionMatrix();
    const way = new THREE.Vector3(...from).normalize();
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z));
    // the nearest place from which the whole object can be seen
    let [near, far] = [size * 0.3, size * 12];
    for (let i = 0; i < 24; i++) {
      const d = (near + far) / 2;
      v.camera.position.copy(c).addScaledVector(way, d);
      v.camera.lookAt(c);
      v.camera.updateMatrixWorld();
      const fits = corners.every((q) => {
        const e = q.clone().applyMatrix4(v.camera.matrixWorldInverse);
        const p = q.clone().project(v.camera);
        return e.z < 0 && Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.88;
      });
      if (fits) far = d;
      else near = d;
    }
    v.camera.position.copy(c).addScaledVector(way, far);
    v.controls.target.copy(c);
    v.controls.update();
    v.draw();
  };
  const homeRef = useRef(home);
  homeRef.current = home;
  useEffect(() => homeRef.current(), [fit]);

  if (broken) return <p className="py-8 text-center text-[12px] text-plant-400">{t('This device cannot show 3D here.')}</p>;
  return (
    <div className="relative">
      <div ref={box} role="img" aria-label={label} className="relative w-full overflow-hidden rounded-md" style={{ height }}>
        <div ref={layer} className="pointer-events-none absolute inset-0">
          {tags.map((g, i) => (
            <span key={i} className="absolute left-0 top-0 whitespace-nowrap rounded bg-plant-950/75 px-1 font-mono text-[10px] text-plant-100" style={{ color: g.color }}>
              {g.text}
            </span>
          ))}
        </div>
      </div>
      <button type="button" onClick={home} className="absolute right-1 top-1 rounded border border-white/[0.08] bg-plant-950/70 px-2 py-1 text-[10px] text-plant-300">
        {t('Reset view')}
      </button>
    </div>
  );
}

/** a round number not above v: 1, 2 or 5 times a power of ten */
export function roundDown(v: number) {
  if (!(v > 0) || !Number.isFinite(v)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([5, 2, 1].find((k) => k * p <= v * (1 + 1e-9)) ?? 1) * p;
}

const [BLUE, GREY, RED] = [new THREE.Color('#2f6fde'), new THREE.Color('#c3cad3'), new THREE.Color('#dd3f3f')];
/** −1 blue (pressed) … 0 grey … +1 red (pulled) */
export const signed = (u: number) => GREY.clone().lerp(u < 0 ? BLUE : RED, Math.min(1, Math.abs(u)));

export function Scale({ left, right, both = true }: { left: string; right: string; both?: boolean }) {
  return (
    <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] text-plant-300">
      <span>{left}</span>
      <span className="h-2 flex-1 rounded-full" style={{ background: both ? 'linear-gradient(90deg,#2f6fde,#c3cad3,#dd3f3f)' : 'linear-gradient(90deg,#c3cad3,#dd3f3f)' }} />
      <span>{right}</span>
    </div>
  );
}

/** side faces between rings of points, plus nothing at the ends; `at(i, k)`: point k of ring i */
export function skin(rings: number, points: number, at: (i: number, k: number) => { p: THREE.Vector3; c: THREE.Color }, smooth: boolean) {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < rings; i++) for (let k = 0; k < points; k++) {
    const { p, c } = at(i, k);
    pos.push(p.x, p.y, p.z);
    col.push(c.r, c.g, c.b);
    if (i + 1 < rings) {
      const [a, b, d, e] = [i * points + k, i * points + ((k + 1) % points), (i + 1) * points + k, (i + 1) * points + ((k + 1) % points)];
      idx.push(a, b, d, b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.65, metalness: 0.1, flatShading: !smooth }));
}
export const solidMat = (color: string, opacity = 1) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, transparent: opacity < 1, opacity, side: THREE.DoubleSide });

/** arrow from a to b */
export function arrow(a: THREE.Vector3, b: THREE.Vector3, r: number, color: string) {
  const g = new THREE.Group();
  const d = b.clone().sub(a);
  const L = d.length();
  if (L < 1e-9) return g;
  const head = Math.min(6 * r, L * 0.5);
  const m = solidMat(color);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L - head, 10), m);
  shaft.position.y = (L - head) / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(2.6 * r, head, 14), m);
  tip.position.y = L - head / 2;
  g.add(shaft, tip);
  g.position.copy(a);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return g;
}
