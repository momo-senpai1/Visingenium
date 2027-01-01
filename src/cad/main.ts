/**
 * The 3D model page inside the myPen app: shows an STL or STEP file, its sizes and distances, and gives
 * the app a picture for the page plus a small packed model, so that it can be turned again later.
 * The app serves the file as /model?kind=stl|step|packed. Nothing is sent anywhere.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import wasmUrl from 'occt-import-js/dist/occt-import-js.wasm?url';
import { bounds, pack, readStl, size, triangles, unpack, type Model } from './model';
import StepWorker from './step.worker?worker&inline';
import './cad.css';

const q = new URLSearchParams(window.location.search);
const stored = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const german = stored('ts-lang') === 'de';
const dark = stored('ts-theme') === 'dark';
document.documentElement.classList.toggle('dark', dark);
document.documentElement.lang = german ? 'de' : 'en';
const w = (en: string, de: string) => (german ? de : en);
const num = (v: number) => size(v, german);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const e = document.createElement(tag);
  e.className = className;
  e.textContent = text;
  return e;
};
const stage = el('main', 'stage');
const status = el('div', 'status');
const bar = el('div', 'bar');
document.body.append(stage, status, bar);

const say = (text: string, bad = false) => {
  status.textContent = text;
  status.classList.toggle('bad', bad);
  status.hidden = !text;
};

async function load(): Promise<Model> {
  const kind = q.get('kind');
  const got = await fetch(q.get('file') ?? '/model');
  if (!got.ok) throw new Error(w('The file could not be opened.', 'Die Datei konnte nicht geöffnet werden.'));
  const file = await got.arrayBuffer();
  if (kind === 'packed') {
    const m = unpack(file);
    if (!m) throw new Error(w('This model is damaged.', 'Dieses Modell ist beschädigt.'));
    return m;
  }
  if (kind === 'stl') {
    const m = readStl(file);
    if (!m) throw new Error(w('This STL file is damaged or empty.', 'Diese STL-Datei ist beschädigt oder leer.'));
    return m;
  }
  const wasm = await (await fetch(wasmUrl)).arrayBuffer();
  const start = Date.now();
  const long = file.byteLength > 4e6;
  const tick = () => say(`${w('Reading the STEP file…', 'STEP-Datei wird gelesen …')} ${Math.round((Date.now() - start) / 1000)} s${long ? `\n${w('Large assemblies take a minute or more. Later the model opens at once.', 'Große Baugruppen brauchen eine Minute oder mehr. Später öffnet sich das Modell sofort.')}` : ''}`);
  tick();
  const timer = setInterval(tick, 1000);
  const worker = new StepWorker();
  try {
    return await new Promise<Model>((done, fail) => {
      const bad = (why?: string) => fail(new Error(w('This STEP file cannot be read. It may be damaged, hold no solid body, or be too large for this device. An STL export of it may work.', 'Diese STEP-Datei kann nicht gelesen werden. Vielleicht ist sie beschädigt, enthält keinen Körper oder ist zu groß für dieses Gerät. Ein STL-Export könnte gehen.') + (why ? `\n(${why.slice(0, 120)})` : '')));
      worker.onmessage = (e: MessageEvent<{ model?: Model | null; error?: string }>) => (e.data.model ? done(e.data.model) : bad(e.data.error));
      worker.onerror = (e) => bad(e.message);
      worker.postMessage({ file, wasm }, [file, wasm]);
    });
  } finally {
    clearInterval(timer);
    worker.terminate();
  }
}

const base64 = (b: ArrayBuffer) => {
  const bytes = new Uint8Array(b);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

type Line = { a: THREE.Vector3; b: THREE.Vector3; /** drawn beside the body, with thin lines to a and b */ beside?: true; text: string; color: string };

function show(model: Model) {
  const { lo, hi, size: dim } = bounds(model);
  const whole = Math.hypot(...dim) || 1;
  const middle = new THREE.Vector3(...lo.map((v, k) => (v + hi[k]!) / 2));
  const unit = model.unit ? ` ${model.unit}` : '';

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const ratio = Math.min(window.devicePixelRatio, 2);
  const over = el('canvas', 'over');
  stage.append(renderer.domElement, over);
  const scene = new THREE.Scene();
  // CAD programs draw with parallel lines and with z upwards
  const camera = new THREE.OrthographicCamera();
  camera.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8794, 2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  scene.add(sun, sun.target);
  sun.target.position.copy(middle);

  const body = new THREE.Group();
  const lines = new THREE.Group();
  const withEdges = triangles(model) <= 400_000;
  for (const g of model.groups) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(g.position, 3));
    geo.setIndex(new THREE.BufferAttribute(g.index, 1));
    // STEP keeps the corners of every face apart, so its round faces become smooth and its edges stay sharp
    if (model.unit) geo.computeVertexNormals();
    else geo = geo.toNonIndexed();
    if (!model.unit) geo.computeVertexNormals();
    const color = g.color ? new THREE.Color().setRGB(...g.color, THREE.SRGBColorSpace) : new THREE.Color('#9fb0c3');
    body.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
    if (withEdges) lines.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: '#1f2937', transparent: true, opacity: 0.55 })));
  }
  scene.add(body, lines);

  const controls = new OrbitControls(camera, renderer.domElement);
  let sizes = true;
  let measuring = false;
  let points: THREE.Vector3[] = [];

  /** The three sizes of the box around the body, on the sides that face the reader. */
  const dimensions = (): Line[] => {
    const eye = camera.position.clone().sub(controls.target);
    const side = (k: 0 | 1) => (eye.getComponent(k) >= 0 ? 1 : -1);
    const edge = (k: 0 | 1, s: number) => (s > 0 ? hi[k]! : lo[k]!);
    const [sx, sy] = [side(0), side(1)];
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const [x0, y0, z0, x1, y1, z1] = [lo[0]!, lo[1]!, lo[2]!, hi[0]!, hi[1]!, hi[2]!];
    const y = edge(1, sy);
    const x = edge(0, sx);
    // seen from below the upper edges are the outline
    const z = eye.z >= 0 ? z0 : z1;
    // of the two upright edges at the outline the one further right
    const right = (p: THREE.Vector3) => p.clone().project(camera).x;
    const first = right(v(x, edge(1, -sy), z0)) >= right(v(edge(0, -sx), y, z0));
    const [ux, uy] = first ? [x, edge(1, -sy)] : [edge(0, -sx), y];
    const line = (a: THREE.Vector3, b: THREE.Vector3, value: number, color: string): Line => ({ a, b, beside: true, text: `${num(value)}${unit}`, color });
    return [
      line(v(x0, y, z), v(x1, y, z), dim[0]!, '#b4232f'),
      line(v(x, y0, z), v(x, y1, z), dim[1]!, '#1b7f3b'),
      line(v(ux, uy, z0), v(ux, uy, z1), dim[2]!, '#1d5fc4'),
    ];
  };

  const drawn = (): Line[] => [
    ...(sizes ? dimensions() : []),
    ...(points.length === 2 ? [{ a: points[0]!, b: points[1]!, text: `${num(points[0]!.distanceTo(points[1]!))}${unit}`, color: '#a34a00' }] : []),
  ];

  /** Lines, arrows and numbers over the body: the same on the screen and in the picture. */
  const write = (c: CanvasRenderingContext2D, wide: number, high: number, scale: number, onWhite: boolean) => {
    const at = (p: THREE.Vector3) => {
      const s = p.clone().project(camera);
      return [((s.x + 1) / 2) * wide, ((1 - s.y) / 2) * high] as const;
    };
    const taken: [number, number][] = [];
    c.lineCap = 'round';
    c.font = `600 ${13 * scale}px Inter, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const l of drawn()) {
      let [[ax, ay], [bx, by]] = [at(l.a), at(l.b)];
      const long = Math.hypot(bx - ax, by - ay);
      // seen from the end it would only be a dot
      if (long < 14 * scale) continue;
      const [dx, dy] = [(bx - ax) / long, (by - ay) / long];
      c.strokeStyle = c.fillStyle = onWhite ? l.color : `color-mix(in srgb, ${l.color} 60%, white)`;
      if (l.beside) {
        // away from the middle of the body, however it is turned
        const [cx, cy] = at(middle);
        const s = (ax - cx) * -dy + (ay - cy) * dx >= 0 ? 1 : -1;
        const [ox, oy] = [-dy * s * 30 * scale, dx * s * 30 * scale];
        c.lineWidth = 0.7 * scale;
        c.beginPath();
        for (const [x, y] of [[ax, ay], [bx, by]] as const) {
          c.moveTo(x + ox * 0.15, y + oy * 0.15);
          c.lineTo(x + ox * 1.2, y + oy * 1.2);
        }
        c.stroke();
        [ax, ay, bx, by] = [ax + ox, ay + oy, bx + ox, by + oy];
      }
      c.lineWidth = 1.4 * scale;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      const head = Math.min(8 * scale, long / 3);
      for (const [x, y, s] of [[ax, ay, 1], [bx, by, -1]] as const) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (dx * head - dy * head * 0.3) * s, y + (dy * head + dx * head * 0.3) * s);
        c.lineTo(x + (dx * head + dy * head * 0.3) * s, y + (dy * head - dx * head * 0.3) * s);
        c.fill();
      }
      const half = c.measureText(l.text).width / 2 + 5 * scale;
      const mx = Math.min(wide - half, Math.max(half, (ax + bx) / 2));
      let my = (ay + by) / 2;
      while (taken.some(([tx, ty]) => Math.abs(tx - mx) < half * 2 && Math.abs(ty - my) < 20 * scale)) my += 21 * scale;
      taken.push([mx, my]);
      const ink = c.fillStyle;
      c.fillStyle = onWhite ? '#ffffff' : '#10151c';
      c.globalAlpha = 0.88;
      c.fillRect(mx - half, my - 10 * scale, half * 2, 20 * scale);
      c.globalAlpha = 1;
      c.fillStyle = ink;
      c.fillText(l.text, mx, my + scale * 0.5);
    }
    for (const p of points) {
      const [x, y] = at(p);
      c.fillStyle = '#e8790c';
      c.beginPath();
      c.arc(x, y, 4.5 * scale, 0, 7);
      c.fill();
    }
  };

  let asked = 0;
  const paint = () => {
    asked = 0;
    // the light comes over the left shoulder of the reader
    const eye = camera.position.clone().sub(controls.target);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    sun.position.copy(middle).add(eye).addScaledVector(right, -eye.length() * 0.5).add(new THREE.Vector3(0, 0, eye.length() * 0.6));
    renderer.render(scene, camera);
    const c = over.getContext('2d')!;
    c.clearRect(0, 0, over.width, over.height);
    write(c, over.width, over.height, ratio, !dark);
  };
  const draw = () => {
    asked ||= requestAnimationFrame(paint);
  };
  controls.addEventListener('change', draw);

  const frame = () => {
    const [cw, ch] = [stage.clientWidth || 1, stage.clientHeight || 1];
    // at zoom 1 the whole body with its sizes fits, however it is turned
    const half = (whole / 2) * 1.12;
    const f = cw / ch;
    camera.left = -half * Math.max(1, f);
    camera.right = -camera.left;
    camera.top = half * Math.max(1, 1 / f);
    camera.bottom = -camera.top;
    camera.near = 0;
    camera.far = whole * 12;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(cw, ch);
    over.width = cw * ratio;
    over.height = ch * ratio;
    draw();
  };
  /** How far to zoom so that the body and its sizes fill the picture. */
  const filled = () => {
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    let [x, y] = [0, 0];
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Vector3(...[0, 1, 2].map((k) => ((i >> k) & 1 ? hi[k]! : lo[k]!))).project(camera);
      [x, y] = [Math.max(x, Math.abs(s.x)), Math.max(y, Math.abs(s.y))];
    }
    const room = (v: number) => Math.max(0.4, 1 - 130 / v);
    return Math.min(room(stage.clientWidth) / (x || 1), room(stage.clientHeight) / (y || 1));
  };
  const look = (d: [number, number, number], target = middle, zoom?: number) => {
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...d).normalize(), whole * 5);
    camera.lookAt(target);
    camera.zoom = zoom ?? filled();
    camera.updateProjectionMatrix();
    controls.update();
    camera.updateMatrixWorld();
    draw();
  };
  new ResizeObserver(frame).observe(stage);
  frame();
  const saved = (q.get('view') ?? '').split(',').map(Number);
  if (saved.length === 9 && saved.every(Number.isFinite) && Math.hypot(saved[0]!, saved[1]!, saved[2]!) > 0 && saved[6]! > 0) {
    look([saved[0]!, saved[1]!, saved[2]!], new THREE.Vector3(saved[3], saved[4], saved[5]), saved[6]);
    sizes = saved[7] !== 0;
    lines.visible = saved[8] !== 0;
  } else look([1, -1.25, 0.8]);

  // buttons
  const button = (text: string, act: () => void, on?: () => boolean) => {
    const b = el('button', '', text);
    b.type = 'button';
    const mark = () => {
      if (!on) return;
      b.classList.toggle('on', on());
      b.setAttribute('aria-pressed', String(on()));
    };
    b.onclick = () => {
      act();
      mark();
      draw();
    };
    mark();
    return b;
  };
  const views = el('div', 'set');
  views.append(
    button(w('Isometric', 'Isometrisch'), () => look([1, -1.25, 0.8])),
    button(w('Front', 'Vorne'), () => look([0, -1, 0])),
    button(w('Right', 'Rechts'), () => look([1, 0, 0])),
    // not exactly from above, where "up" would have no direction
    button(w('Top', 'Oben'), () => look([0, -1e-4, 1])),
  );
  const info = el('p', 'info');
  const facts = [
    `${dim.map(num).join(' × ')}${unit}`,
    ...(model.parts > 1 ? [`${model.parts} ${w('parts', 'Teile')}`] : []),
    `${triangles(model).toLocaleString(german ? 'de' : 'en')} ${w('triangles', 'Dreiecke')}`,
    ...(model.unit ? [] : [w('STL files hold no unit', 'STL-Dateien enthalten keine Einheit')]),
  ].join(' · ');
  const tell = () => {
    const [a, b] = points;
    // rounding errors are no distance
    const step = (v: number) => num(Math.abs(v) < whole * 1e-6 ? 0 : Math.abs(v));
    info.textContent =
      a && b
        ? `${w('Distance', 'Abstand')} ${num(a.distanceTo(b))}${unit} · Δx ${step(a.x - b.x)} · Δy ${step(a.y - b.y)} · Δz ${step(a.z - b.z)}`
        : measuring
          ? w('Tap two points on the body. Near a corner the point goes onto the corner.', 'Tippe zwei Punkte auf dem Körper an. Nahe einer Ecke springt der Punkt auf die Ecke.')
          : facts;
  };
  const options = el('div', 'set');
  options.append(
    button(w('Sizes', 'Maße'), () => (sizes = !sizes), () => sizes),
    ...(withEdges ? [button(w('Edges', 'Kanten'), () => (lines.visible = !lines.visible), () => lines.visible)] : []),
    button(w('Measure', 'Messen'), () => {
      measuring = !measuring;
      points = [];
      tell();
    }, () => measuring),
  );
  const put = button(w('Put on Page', 'Auf die Seite'), () => {
    give(picture());
  });
  put.classList.add('main');
  bar.replaceChildren(views, options, info, put);
  tell();

  // measuring
  let down = [0, 0];
  let fingers = 0;
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers = 0;
    fingers++;
    down = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!measuring || fingers > 1 || Math.hypot(e.clientX - down[0]!, e.clientY - down[1]!) > 8) return;
    const r = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObjects(body.children)[0];
    if (!hit?.face) return;
    const p = (hit.object as THREE.Mesh).geometry.getAttribute('position');
    const far = (v: THREE.Vector3) => {
      const s = v.clone().project(camera);
      return Math.hypot(((s.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - s.y) / 2) * r.height + r.top - e.clientY);
    };
    const corner = [hit.face.a, hit.face.b, hit.face.c].map((i) => new THREE.Vector3().fromBufferAttribute(p, i)).sort((a, b) => far(a) - far(b))[0]!;
    points = [...(points.length === 2 ? [] : points), far(corner) < 16 ? corner : hit.point];
    tell();
    draw();
  });

  /** The body as it is seen now, on white, without the empty room around it. */
  const picture = () => {
    const [cw, ch] = [stage.clientWidth, stage.clientHeight];
    const f = 1600 / Math.max(cw, ch);
    const [pw, ph] = [Math.round(cw * f), Math.round(ch * f)];
    renderer.setPixelRatio(1);
    renderer.setSize(pw, ph, false);
    renderer.render(scene, camera);
    const all = el('canvas');
    all.width = pw;
    all.height = ph;
    const c = all.getContext('2d')!;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, pw, ph);
    c.drawImage(renderer.domElement, 0, 0);
    write(c, pw, ph, f, true);
    // cut to what is drawn
    const px = new Uint32Array(c.getImageData(0, 0, pw, ph).data.buffer);
    let [l, t, r, b] = [pw, ph, 0, 0];
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) if (px[y * pw + x] !== 0xffffffff) {
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > b) b = y;
    }
    if (r < l) [l, t, r, b] = [0, 0, pw - 1, ph - 1];
    const edge = Math.round(8 * f);
    const cut = el('canvas');
    cut.width = r - l + 1 + 2 * edge;
    cut.height = b - t + 1 + 2 * edge;
    const k = cut.getContext('2d')!;
    k.fillStyle = '#ffffff';
    k.fillRect(0, 0, cut.width, cut.height);
    k.drawImage(all, l, t, r - l + 1, b - t + 1, edge, edge, r - l + 1, b - t + 1);
    frame();
    return cut;
  };

  let packed: string | null = null;
  const give = (image: HTMLCanvasElement) => {
    // a model that came from the note is there already
    packed ??= q.get('kind') === 'packed' ? '' : base64(pack(model));
    const d = camera.position.clone().sub(controls.target).normalize();
    const round = (v: number) => Number(v.toPrecision(7));
    ready = {
      info: JSON.stringify({
        width: image.width,
        height: image.height,
        size: `${dim.map(num).join(' × ')}${unit}`,
        view: [d.x, d.y, d.z, ...controls.target.toArray(), camera.zoom, sizes ? 1 : 0, lines.visible ? 1 : 0].map(round),
      }),
      png: image.toDataURL('image/png').split(',')[1]!,
      mesh: packed,
    };
    window.location.href = 'mypen://model';
  };
}

/** What the app fetches after mypen://model, in pieces, because one very long answer could fail. */
let ready = { info: '', png: '', mesh: '' };
const PIECE = 1_000_000; // a multiple of 4, so that every piece is whole base64
Object.assign(window, { myPenModel: { info: () => ready.info, part: (what: 'png' | 'mesh', i: number) => ready[what].slice(i * PIECE, (i + 1) * PIECE) } });

say(w('Opening…', 'Wird geöffnet …'));
load()
  .then((m) => {
    say('');
    show(m);
  })
  .catch((e: unknown) => say(e instanceof Error ? e.message : String(e), true));
