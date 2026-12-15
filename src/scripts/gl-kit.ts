/**
 * WEB-0019: the shared 3D kit for the cinematic home page (reference video study,
 * project files website/reference-video/study.md). World units are metres; y is up, a truck drives along +x.
 * Everything is built in code: our own crane and our own truck with our own livery (BRIEF: no other brand).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

export const INK = 0x15171b;
export const GOLD = 0xa87b1e;
export const GOLD_LIGHT = 0xd4a646;
/** Crane and site paint: the brand gold, a little brighter as paint so it reads gold, not brown, in daylight. */
export const PAINT_GOLD = 0xc08d24;

/* ---------- look ---------- */

/** Filmic tone mapping, soft shadows and a real sky (CC0 HDRI from @pmndrs/assets) for reflections. */
export async function filmLook(renderer: THREE.WebGLRenderer, scene: THREE.Scene, exposure = 1) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const { default: url } = await import('@pmndrs/assets/hdri/city.exr.js');
  const tex = await new EXRLoader().loadAsync(url as string);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  scene.environment = env;
  return env;
}

export function sunLight(color: number, intensity: number, half: number, mapSize = 2048) {
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  const c = sun.shadow.camera;
  c.left = c.bottom = -half;
  c.right = c.top = half;
  c.near = 1;
  c.far = 400;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  return sun;
}

export const paint = (color: number, rough = 0.35, clear = 1) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    metalness: 0.15,
    clearcoat: clear,
    clearcoatRoughness: 0.12,
  });
export const steelMat = (color = 0x9aa0a8, rough = 0.32) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 1 });
export const matte = (color: number, rough = 0.8) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
export const glassMat = () =>
  new THREE.MeshPhysicalMaterial({
    color: 0x0b1017,
    roughness: 0.03,
    metalness: 0.2,
    clearcoat: 1,
    envMapIntensity: 1.4,
  });

/* ---------- procedural textures ---------- */

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Vertical ribs (a box trailer's corrugated side) as a normal map. */
export function ribNormal(ribs: number) {
  return canvasTex(
    512,
    8,
    (g) => {
      const img = g.createImageData(512, 8);
      for (let x = 0; x < 512; x++) {
        const nx = Math.sin(((x / 512) * ribs * Math.PI * 2) % (Math.PI * 2)) * 0.55;
        for (let y = 0; y < 8; y++) {
          const i = (y * 512 + x) * 4;
          img.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
          img.data[i + 1] = 128;
          img.data[i + 2] = 255;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
    },
    false,
  );
}

/** Concrete / asphalt: soft noise with a few joints, tiles. */
export function groundTex(base: string, joints: boolean) {
  const t = canvasTex(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const v = Math.random();
      g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      const s = 1 + Math.random() * 3;
      g.fillRect(Math.random() * 512, Math.random() * 512, s, s);
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = 'rgba(0,0,0,0.035)';
      g.beginPath();
      g.ellipse(
        Math.random() * 512,
        Math.random() * 512,
        20 + Math.random() * 60,
        10 + Math.random() * 40,
        Math.random() * 3,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
    if (joints) {
      g.strokeStyle = 'rgba(0,0,0,0.18)';
      g.lineWidth = 2;
      g.strokeRect(0, 0, 512, 512);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const svgImage = (svg: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });

/* ---------- bars and the lattice crane ---------- */

const UP = new THREE.Vector3(0, 1, 0);
/** A round bar from a to b, as geometry (merged later). */
function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  g.deleteAttribute('uv');
  return g;
}
function block(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  g.deleteAttribute('uv');
  return g;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Crane {
  group: THREE.Group;
  /** World-space x where the trolley sits (set it, then call update). */
  trolley: THREE.Group;
  /** Pivot at the trolley: rotate .rotation.z for the load's swing. */
  swing: THREE.Group;
  hookBlock: THREE.Group;
  /** Two falls of wire rope from the trolley to the hook block. */
  setHookDrop(drop: number): void;
  jibY: number;
}

/**
 * A flat-top tower crane: square lattice mast, triangular lattice jib to +x, counter-jib with
 * counterweights to −x, operator cab, trolley and hook block. mastH = height of the jib's bottom chord.
 */
export function buildCrane(opts: {
  mastH: number;
  jib: number;
  counterJib: number;
  color?: number;
  detail?: boolean;
}): Crane {
  const { mastH, jib, counterJib } = opts;
  const detail = opts.detail ?? true;
  const S = 1.7; // mast width
  const h = S / 2;
  const r = detail ? 0.075 : 0.11;
  const rb = detail ? 0.035 : 0.06;
  const paintG: THREE.BufferGeometry[] = [];
  const darkG: THREE.BufferGeometry[] = [];
  const concG: THREE.BufferGeometry[] = [];

  // mast: four chords, bracing on every face
  const corners = [V(-h, 0, -h), V(h, 0, -h), V(h, 0, h), V(-h, 0, h)];
  for (const c of corners) paintG.push(bar(V(c.x, 0, c.z), V(c.x, mastH, c.z), r));
  const step = S;
  for (let y = 0; y < mastH - 0.01; y += step) {
    const y2 = Math.min(mastH, y + step);
    for (let f = 0; f < 4; f++) {
      const a = corners[f];
      const b = corners[(f + 1) % 4];
      paintG.push(bar(V(a.x, y, a.z), V(b.x, y, b.z), rb));
      if (detail || f % 2 === 0) paintG.push(bar(V(a.x, y, a.z), V(b.x, y2, b.z), rb));
    }
  }
  // base: concrete footing and cross beams
  concG.push(block(6, 1.2, 6, 0, 0.6, 0));
  darkG.push(block(7, 0.35, 0.5, 0, 1.3, 0), block(0.5, 0.35, 7, 0, 1.3, 0));

  // slewing ring, cab
  darkG.push(block(2.2, 0.6, 2.2, 0, mastH + 0.3, 0));
  const top = mastH + 0.6;
  // jib: triangle section, bottom chords at z ±0.7, top chord 1.5 m up
  const jz = 0.7;
  const jh = 1.5;
  const jibEnd = jib;
  paintG.push(bar(V(-0.2, top, jz), V(jibEnd, top, jz), r), bar(V(-0.2, top, -jz), V(jibEnd, top, -jz), r));
  paintG.push(bar(V(-0.2, top + jh, 0), V(jibEnd - 1.2, top + jh * 0.25, 0), r));
  const seg = 2;
  for (let x = 0; x < jibEnd - 0.5; x += seg) {
    const t1 = top + jh * (1 - (0.75 * x) / jibEnd);
    const t2 = top + jh * (1 - (0.75 * Math.min(jibEnd, x + seg)) / jibEnd);
    paintG.push(bar(V(x, top, jz), V(x, top, -jz), rb));
    paintG.push(bar(V(x, top, jz), V(x + seg / 2, t1 + (t2 - t1) / 2, 0), rb));
    paintG.push(bar(V(x, top, -jz), V(x + seg / 2, t1 + (t2 - t1) / 2, 0), rb));
    paintG.push(bar(V(x + seg / 2, t1 + (t2 - t1) / 2, 0), V(x + seg, top, jz), rb));
    paintG.push(bar(V(x + seg / 2, t1 + (t2 - t1) / 2, 0), V(x + seg, top, -jz), rb));
  }
  // counter-jib: flat platform with walkway rails and concrete counterweights
  const cj = -counterJib;
  paintG.push(
    bar(V(0, top, jz + 0.3), V(cj, top, jz + 0.3), r),
    bar(V(0, top, -jz - 0.3), V(cj, top, -jz - 0.3), r),
  );
  paintG.push(bar(V(0, top + 1.1, jz + 0.3), V(cj + 1, top + 1.1, jz + 0.3), rb));
  paintG.push(bar(V(0, top + 1.1, -jz - 0.3), V(cj + 1, top + 1.1, -jz - 0.3), rb));
  for (let x = 0; x > cj; x -= 2) {
    paintG.push(bar(V(x, top, jz + 0.3), V(x, top, -jz - 0.3), rb));
    paintG.push(bar(V(x, top, jz + 0.3), V(x, top + 1.1, jz + 0.3), rb));
    paintG.push(bar(V(x, top, -jz - 0.3), V(x, top + 1.1, -jz - 0.3), rb));
  }
  darkG.push(block(-cj - 1, 0.12, 2, cj / 2, top + 0.06, 0));
  for (let i = 0; i < 4; i++) concG.push(block(0.85, 2.4, 2.3, cj + 0.6 + i * 0.95, top - 0.9, 0));
  darkG.push(block(2.2, 1.4, 1.6, cj + 6, top + 0.75, 0)); // hoist winch house
  // cab with glass front
  const cab = new THREE.Mesh(
    new RoundedBoxGeometry(1.8, 2.1, 1.6, 2, 0.12),
    paint(opts.color ?? PAINT_GOLD, 0.4),
  );
  cab.position.set(1.1, top - 0.7, 1.6);
  const cabGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), glassMat());
  cabGlass.position.set(1.1, top - 0.45, 2.41);

  const group = new THREE.Group();
  const paintM = paint(opts.color ?? PAINT_GOLD, 0.42, 0.6);
  const dark = matte(0x2a2d33, 0.6);
  const conc = matte(0x9c9a95, 0.95);
  const meshes = [
    new THREE.Mesh(mergeGeometries(paintG), paintM),
    new THREE.Mesh(mergeGeometries(darkG), dark),
    new THREE.Mesh(mergeGeometries(concG), conc),
    cab,
    cabGlass,
  ];
  for (const m of meshes) {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // trolley + hook block (moving parts)
  const trolley = new THREE.Group();
  trolley.position.set(jib * 0.5, top - 0.1, 0);
  const tbody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.7), dark);
  tbody.castShadow = true;
  trolley.add(tbody);
  for (const sx of [-0.45, 0.45])
    for (const sz of [-0.7, 0.7]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), steelMat());
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(sx, 0.22, sz);
      trolley.add(wheel);
    }
  group.add(trolley);

  const rope = steelMat(0x3b3f45, 0.5);
  const swing = new THREE.Group();
  swing.position.y = -0.2;
  trolley.add(swing);
  const falls = [-0.22, 0.22].map((z) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), rope);
    m.position.z = z;
    swing.add(m);
    return m;
  });
  const hookBlock = new THREE.Group();
  const blockMat = paint(PAINT_GOLD, 0.4, 0.8);
  const sheaveBox = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.95, 0.75, 2, 0.08), blockMat);
  sheaveBox.castShadow = true;
  hookBlock.add(sheaveBox);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.82), dark);
  cheek.position.y = -0.55;
  hookBlock.add(cheek);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.35, 10), steelMat(0x6b7078));
  shank.position.y = -0.85;
  hookBlock.add(shank);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 10, 24, Math.PI * 1.45), dark);
  hook.rotation.z = Math.PI * 0.95;
  hook.position.set(0.04, -1.2, 0);
  hook.castShadow = true;
  hookBlock.add(hook);
  swing.add(hookBlock);

  const setHookDrop = (drop: number) => {
    for (const f of falls) {
      f.scale.y = drop;
      f.position.y = -drop / 2;
    }
    hookBlock.position.y = -drop - 0.45;
  };
  setHookDrop(4);
  return { group, trolley, swing, hookBlock, setHookDrop, jibY: top };
}

/* ---------- logo in 3D ---------- */

type Paths = ReturnType<SVGLoader['parse']>['paths'];
const fillOf = (p: Paths[number]) =>
  String((p.userData as { style?: { fill?: string } } | undefined)?.style?.fill ?? '').toUpperCase();

/**
 * The wordmark as solid letters (ink) plus the I as a separate solid steel beam, scaled to metres.
 * Returned in "word space": origin at the centre of the word's cap line box, y up.
 */
export function buildWordmark(svg: string, scale: number, depth: number) {
  const parsed = new SVGLoader().parse(svg);
  const ink = paint(INK, 0.55, 0.3);
  const beamMat = paint(GOLD, 0.3, 1);
  beamMat.metalness = 0.55;
  const make = (paths: Paths, mat: THREE.Material, d: number) => {
    const geos: THREE.BufferGeometry[] = [];
    for (const p of paths)
      for (const shape of p.toShapes()) {
        const g = new THREE.ExtrudeGeometry(shape, {
          depth: d / scale,
          bevelEnabled: true,
          bevelThickness: 1.2,
          bevelSize: 0.9,
          bevelSegments: 2,
          curveSegments: 8,
        });
        geos.push(g);
      }
    const g = mergeGeometries(geos);
    // svg y-down → y-up; centre on the cap box (x 49..1130, y 48..130.5)
    g.translate(-589.5, -89.3, -(d / scale) / 2);
    g.scale(scale, -scale, scale);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  const letters = make(
    parsed.paths.filter((p) => fillOf(p) !== '#A87B1E'),
    ink,
    depth,
  );
  const iPaths = parsed.paths.filter((p) => fillOf(p) === '#A87B1E');
  const beam = make(iPaths, beamMat, depth * 1.6);
  // the beam's own pivot: top centre of its top flange (svg 528.7, 48.2)
  const pivot = new THREE.Vector3((528.7 - 589.5) * scale, -(48.2 - 89.3) * scale, 0);
  beam.geometry.translate(-pivot.x, -pivot.y, 0);
  const beamHolder = new THREE.Group();
  beamHolder.position.copy(pivot);
  beamHolder.add(beam);
  // flange half-width for the slings
  const flange = (552 - 505) * 0.5 * scale;
  return { letters, beamHolder, beam, pivot, flange };
}

/* ---------- the truck ---------- */

export interface Truck {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  wheelR: number;
  doors: { hinge: THREE.Group; side: number }[];
  /** x of the trailer's rear face, door centre height, and the inside of the box (for the fly-through). */
  rearX: number;
  doorY: number;
  boxH: number;
}

/**
 * A cab-over tractor unit with a 13.6 m box semi-trailer, in our own livery (ink, a gold blade
 * across the side, the wordmark, the I on the rear doors). Front faces +x. Ground at y = 0.
 */
export async function buildTruck(wordmarkOnDark: string, iObject: string): Promise<Truck> {
  const group = new THREE.Group();
  const wheelR = 0.52;
  const W = 2.55;
  const deckY = 1.22;
  const boxH = 2.75;
  const rearX = -7.7;
  const frontX = 5.9;
  const L = frontX - rearX;

  const [markImg, iImg] = await Promise.all([
    svgImage(wordmarkOnDark),
    svgImage(iObject.replace('#A87B1E', '#D4A646')),
  ]);

  // trailer side livery: ink, two gold blades, the wordmark, a strap line
  const side = (mirror: boolean) =>
    canvasTex(2048, 420, (g) => {
      g.fillStyle = '#16181c';
      g.fillRect(0, 0, 2048, 420);
      if (mirror) {
        g.translate(2048, 0);
        g.scale(-1, 1);
      }
      const grd = g.createLinearGradient(0, 0, 0, 420);
      grd.addColorStop(0, '#d9ab4a');
      grd.addColorStop(1, '#a87b1e');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(170, 0);
      g.lineTo(330, 0);
      g.lineTo(520, 420);
      g.lineTo(360, 420);
      g.fill();
      g.beginPath();
      g.moveTo(1820, 0);
      g.lineTo(1880, 0);
      g.lineTo(2048, 330);
      g.lineTo(2048, 420);
      g.lineTo(1990, 420);
      g.fill();
      if (mirror) {
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      const mw = 980;
      const mh = (mw * 199) / 1178;
      g.drawImage(markImg, 2048 / 2 - mw / 2 + (mirror ? -120 : 120), 70, mw, mh);
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.font = '600 30px Archivo, Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText('DRYWALL  ·  CEILINGS  ·  INSULATION  ·  FINISHING', 2048 / 2 + (mirror ? -120 : 120), 300);
      g.fillStyle = 'rgba(212,166,70,0.9)';
      g.font = '700 26px Archivo, Arial, sans-serif';
      g.fillText('EXCALIBUR-BCR.NL', 2048 / 2 + (mirror ? -120 : 120), 345);
      // road grime low on the side, and the yellow reflective contour marking
      const dirt = g.createLinearGradient(0, 300, 0, 420);
      dirt.addColorStop(0, 'rgba(60,52,40,0)');
      dirt.addColorStop(1, 'rgba(60,52,40,0.38)');
      g.fillStyle = dirt;
      g.fillRect(0, 300, 2048, 120);
      g.fillStyle = 'rgba(242,194,48,0.85)';
      for (let x = 20; x < 2030; x += 64) g.fillRect(x, 408, 40, 5);
      // top corners of the contour
      g.fillRect(10, 8, 90, 4);
      g.fillRect(10, 8, 4, 70);
      g.fillRect(1948, 8, 90, 4);
      g.fillRect(2034, 8, 4, 70);
    });
  const ribs = ribNormal(46);
  const sideMat = (mirror: boolean) =>
    new THREE.MeshPhysicalMaterial({
      map: side(mirror),
      normalMap: ribs,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.42,
      metalness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });
  const inkPaint = paint(0x17191d, 0.45, 0.6);
  const graphite = paint(0x2b2f36, 0.3, 1);
  graphite.metalness = 0.5;
  const goldPaint = paint(GOLD, 0.3, 1);
  goldPaint.metalness = 0.6;
  const chrome = steelMat(0xc9ced4, 0.12);
  const alu = steelMat(0xaeb4bb, 0.3);
  const tread = canvasTex(
    512,
    64,
    (g) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, 512, 64);
      g.fillStyle = '#1a1a1a';
      for (let x = 0; x < 512; x += 16) g.fillRect(x, 20, 7, 24);
      g.fillRect(0, 30, 512, 4);
    },
    false,
  );
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x1b1c1f,
    roughness: 0.92,
    bumpMap: tread,
    bumpScale: 2,
  });
  const black = matte(0x0d0e10, 0.7);
  const cabGlass = () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x1d2733,
      roughness: 0.04,
      metalness: 0.1,
      clearcoat: 1,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x400000,
    emissive: 0xff1a1a,
    emissiveIntensity: 0.9,
  });

  const add = (m: THREE.Mesh, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    r = 0,
  ) =>
    add(
      new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat),
      x,
      y,
      z,
    );

  /* trailer box: corner posts, roof, sides with livery, front wall */
  const bx = (rearX + frontX) / 2;
  const by = deckY + boxH / 2;
  box(L, 0.08, W, alu, bx, deckY + boxH - 0.04, 0);
  for (const s of [1, -1]) {
    const sideP = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.12, boxH - 0.1), sideMat(s < 0));
    if (s < 0) sideP.rotation.y = Math.PI;
    add(sideP, bx, by, s * (W / 2 + 0.002));
  }
  box(0.06, boxH, W, inkPaint, frontX - 0.03, by, 0);
  for (const s of [1, -1]) {
    box(0.12, boxH, 0.1, alu, rearX + 0.06, by, s * (W / 2 - 0.02));
    box(0.12, boxH, 0.1, alu, frontX - 0.06, by, s * (W / 2 - 0.02));
    box(L, 0.1, 0.06, alu, bx, deckY + 0.05, s * (W / 2));
    box(L, 0.08, 0.06, alu, bx, deckY + boxH - 0.04, s * (W / 2));
  }
  // dark inside (seen during the fly-through), with faint ribs catching a little light
  const inside = new THREE.Mesh(
    new THREE.BoxGeometry(L - 0.3, boxH - 0.2, W - 0.2),
    new THREE.MeshStandardMaterial({
      color: 0x1b1d21,
      roughness: 0.9,
      side: THREE.BackSide,
      normalMap: ribs,
    }),
  );
  inside.position.set(bx, by, 0);
  group.add(inside);
  // rear frame, under-run bar, chassis, side guards, landing legs
  box(0.14, 0.16, W, alu, rearX + 0.07, deckY + boxH - 0.08, 0);
  box(0.14, 0.16, W, alu, rearX + 0.07, deckY + 0.08, 0);
  box(0.12, 0.12, W - 0.3, inkPaint, rearX + 0.35, 0.55, 0);
  for (const s of [1, -1]) {
    box(0.06, 0.4, 0.06, inkPaint, rearX + 0.35, 0.8, s * 0.9);
    box(L - 1, 0.28, 0.12, black, bx + 0.5, deckY - 0.2, s * 0.5);
    // side under-run guard: two rails on brackets, not a solid panel
    box(5.2, 0.09, 0.05, alu, -0.2, 0.66, s * (W / 2 - 0.08));
    box(5.2, 0.09, 0.05, alu, -0.2, 0.98, s * (W / 2 - 0.08));
    for (const bxx of [-2.6, -0.2, 2.2]) box(0.06, 0.45, 0.25, black, bxx, 0.9, s * (W / 2 - 0.2));
    // mudflaps behind the axle groups
    box(0.02, 0.55, 0.6, black, -6.85, 0.5, s * (W / 2 - 0.2));
    box(0.02, 0.5, 0.6, black, 3.85, 0.5, s * (W / 2 - 0.2));
    box(0.12, 1.0, 0.12, alu, 2.8, 0.55, s * 0.85);
    // tail lights
    box(0.05, 0.16, 0.5, tailMat, rearX - 0.02, 0.95, s * 0.95);
    box(
      0.05,
      0.1,
      0.14,
      new THREE.MeshStandardMaterial({ color: 0xffa31a, emissive: 0xff8c00, emissiveIntensity: 0.9 }),
      rearX - 0.03,
      0.95,
      s * 1.15,
    );
    box(
      0.05,
      0.08,
      0.12,
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5 }),
      rearX - 0.03,
      0.95,
      s * 0.62,
    );
  }

  /* rear doors: hinged at the outer posts, open to 110° */
  const doorTex = canvasTex(512, 560, (g) => {
    g.fillStyle = '#16181c';
    g.fillRect(0, 0, 512, 560);
    const w = 300;
    const h = (w * 1360) / 640;
    const s2 = Math.min(1, 470 / h);
    g.drawImage(iImg, 256 - (w * s2) / 2, 40, w * s2, h * s2);
  });
  const doorH = boxH - 0.2;
  const doorW = (W - 0.24) / 2;
  const doors = [1, -1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(rearX - 0.02, by, s * (W / 2 - 0.12));
    const tex = doorTex.clone();
    tex.needsUpdate = true;
    // each leaf shows its half of the I (left leaf the left half)
    tex.repeat.set(0.5, 1);
    tex.offset.set(s > 0 ? 0 : 0.5, 0);
    const leafMats = [inkPaint, inkPaint, inkPaint, inkPaint, inkPaint, inkPaint] as THREE.Material[];
    leafMats[1] = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.4,
      metalness: 0.2,
      clearcoat: 0.6,
    });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH, doorW), leafMats);
    // box face 1 = −x (the outside when closed, facing the camera behind the truck)
    leaf.position.z = -s * (doorW / 2);
    leaf.castShadow = true;
    hinge.add(leaf);
    for (const dz of [0.25, 0.75]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, doorH - 0.1, 8), chrome);
      rod.position.set(-0.05, 0, -s * doorW * dz);
      hinge.add(rod);
    }
    for (const hy of [-0.9, 0, 0.9]) {
      const hg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.2), chrome);
      hg.position.set(-0.04, hy, -s * 0.06);
      hinge.add(hg);
    }
    group.add(hinge);
    return { hinge, side: s };
  });

  const pearl = paint(0xe8e6e1, 0.22, 1);
  pearl.metalness = 0.25;
  /* tractor unit (WEB-0021): a modern cab-over built from its side profile — lower body, raked
     windscreen you can see into, side panels with door windows, roof, fenders, lamps and mirrors */
  const cabX0 = 6.5; // back of the cab
  const cabY0 = 1.15; // cab floor
  const cabTop = 3.97; // meets the trailer roof
  const beltY = 2.6; // bottom of the glass
  const glassTop = 3.6;
  const frontLow = 8.86; // nose
  const wsBase = 8.74; // windscreen foot
  const wsTop = 8.56; // windscreen head (raked back)
  const bev = 0.06;

  // lower body: one extruded profile with a rounded nose
  const lowShape = new THREE.Shape();
  lowShape.moveTo(cabX0, cabY0);
  lowShape.lineTo(frontLow - 0.18, cabY0);
  lowShape.quadraticCurveTo(frontLow, cabY0, frontLow, cabY0 + 0.2);
  lowShape.lineTo(frontLow, beltY - 0.25);
  lowShape.quadraticCurveTo(frontLow, beltY, wsBase, beltY);
  lowShape.lineTo(cabX0, beltY);
  lowShape.closePath();
  const lowGeo = new THREE.ExtrudeGeometry(lowShape, {
    depth: W - 2 * bev,
    bevelEnabled: true,
    bevelSize: bev,
    bevelThickness: bev,
    bevelSegments: 4,
    curveSegments: 16,
  });
  lowGeo.translate(0, 0, -(W - 2 * bev) / 2);
  add(new THREE.Mesh(lowGeo, pearl), 0, 0, 0);

  // side panels with the door window cut out (the cut shows the panel's thickness)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(cabX0, beltY - 0.02);
  sideShape.lineTo(wsBase + 0.04, beltY - 0.02);
  sideShape.lineTo(wsTop + 0.02, glassTop);
  sideShape.quadraticCurveTo(wsTop - 0.06, cabTop, wsTop - 0.35, cabTop);
  sideShape.lineTo(cabX0, cabTop);
  sideShape.closePath();
  const win = new THREE.Path();
  win.moveTo(7.55, beltY + 0.12);
  win.lineTo(wsBase - 0.2, beltY + 0.12);
  win.lineTo(wsTop - 0.15, glassTop - 0.1);
  win.lineTo(7.55, glassTop - 0.1);
  win.closePath();
  sideShape.holes.push(win);
  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  for (const s of [1, -1]) {
    const m = add(new THREE.Mesh(sideGeo, pearl), 0, 0, s > 0 ? W / 2 - 0.1 : -W / 2 + 0.04);
    m.castShadow = true;
    // side glass, tinted, set a little inside the panel
    const wg = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(win.getPoints())), cabGlass());
    add(wg, 0, 0, s * (W / 2 - 0.07));
  }
  // roof, header above the windscreen, sun visor, back wall
  box(wsTop - 0.3 - cabX0, 0.1, W, pearl, (cabX0 + wsTop - 0.3) / 2, cabTop - 0.05, 0, 0.04);
  box(0.34, 0.38, W - 0.1, pearl, wsTop - 0.12, glassTop + 0.18, 0, 0.08);
  box(0.26, 0.05, W - 0.2, black, wsTop + 0.08, glassTop + 0.02, 0);
  box(0.06, cabTop - cabY0, W, pearl, cabX0 + 0.03, (cabTop + cabY0) / 2, 0);

  // windscreen: raked glass between the pillars
  const wsLen = Math.hypot(wsBase - wsTop, glassTop - beltY);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.14, wsLen + 0.04), cabGlass());
  ws.position.set((wsBase + wsTop) / 2 + 0.02, (beltY + glassTop) / 2, 0);
  ws.lookAt(ws.position.x + (glassTop - beltY), ws.position.y + (wsBase - wsTop), 0);
  group.add(ws);
  // wipers
  for (const z of [-0.55, 0.45]) {
    const wp = box(0.03, 0.03, 0.95, black, wsBase + 0.02, beltY + 0.08, z);
    wp.rotation.x = 0.18;
  }

  // the cab inside: dim lining, dashboard, two seats, the wheel on the left (EU)
  const lining = new THREE.Mesh(
    new THREE.BoxGeometry(wsBase - cabX0 - 0.1, cabTop - beltY + 0.2, W - 0.14),
    new THREE.MeshStandardMaterial({ color: 0x3a3d43, roughness: 0.9, side: THREE.BackSide }),
  );
  lining.position.set((cabX0 + wsBase) / 2, (cabTop + beltY) / 2 - 0.1, 0);
  group.add(lining);
  const seatMat = matte(0x24262a, 0.85);
  box(0.45, 0.28, W - 0.3, matte(0x1c1e22, 0.7), wsBase - 0.3, beltY + 0.06, 0);
  for (const z of [-0.6, 0.6]) {
    box(0.55, 0.14, 0.55, seatMat, 7.7, beltY + 0.1, z, 0.05);
    const back = box(0.14, 0.85, 0.55, seatMat, 7.38, beltY + 0.55, z, 0.06);
    back.rotation.z = 0.12;
    box(0.1, 0.22, 0.32, seatMat, 7.33, beltY + 1.07, z, 0.04);
  }
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 28), black);
  wheelRim.rotation.y = Math.PI / 2;
  wheelRim.rotation.x = 0.5;
  add(wheelRim, wsBase - 0.52, beltY + 0.42, -0.6);

  // nose: grille with chrome bars, the wordmark, headlights with a gold DRL, bumper, step
  const fx = frontLow + bev + 0.003;
  const nose = (w: number, h: number, mat: THREE.Material, y: number, z = 0, dx = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    p.rotation.y = Math.PI / 2;
    return add(p, fx + dx, y, z);
  };
  const grille = canvasTex(512, 512, (g) => {
    g.fillStyle = '#0a0b0d';
    g.fillRect(0, 0, 512, 512);
    for (let y = 26; y < 512; y += 56) {
      const grd = g.createLinearGradient(0, y, 0, y + 22);
      grd.addColorStop(0, '#e6e9ed');
      grd.addColorStop(0.5, '#8a9099');
      grd.addColorStop(1, '#3d4148');
      g.fillStyle = grd;
      g.fillRect(14, y, 484, 20);
    }
  });
  nose(
    1.7,
    0.78,
    new THREE.MeshStandardMaterial({ map: grille, metalness: 0.8, roughness: 0.25 }),
    cabY0 + 0.78,
  );
  const markTex = canvasTex(1024, 180, (g) => {
    g.clearRect(0, 0, 1024, 180);
    g.drawImage(markImg, 0, 0, 1024, (1024 * 199) / 1178);
  });
  const mark = nose(
    1.25,
    0.21,
    new THREE.MeshBasicMaterial({ map: markTex, transparent: true }),
    cabY0 + 1.3,
    0,
    0.004,
  );
  mark.castShadow = false;
  const lens = new THREE.MeshPhysicalMaterial({
    color: 0xdfe6ee,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1,
    emissive: 0xfff2d6,
    emissiveIntensity: 1.4,
  });
  const drl = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc861, emissiveIntensity: 2.4 });
  for (const s of [1, -1]) {
    box(0.1, 0.24, 0.5, black, fx - 0.03, cabY0 + 0.3, s * 0.92, 0.05);
    box(0.06, 0.16, 0.22, lens, fx + 0.01, cabY0 + 0.31, s * 1.02, 0.04);
    box(0.06, 0.13, 0.16, lens, fx + 0.01, cabY0 + 0.31, s * 0.77, 0.04);
    box(0.04, 0.03, 0.46, drl, fx + 0.03, cabY0 + 0.45, s * 0.92);
    // amber corner marker and fog lamp
    box(
      0.04,
      0.06,
      0.08,
      new THREE.MeshStandardMaterial({ color: 0xffa31a, emissive: 0xff8c00, emissiveIntensity: 1.2 }),
      fx,
      cabY0 + 0.3,
      s * (W / 2 - 0.01),
    );
    box(0.05, 0.09, 0.18, lens, fx - 0.02, 0.86, s * 0.95, 0.03);
  }
  box(0.36, 0.34, W + 0.02, black, frontLow - 0.06, 0.95, 0, 0.07); // bumper
  box(0.3, 0.04, 0.9, alu, frontLow + 0.02, 0.8, 0); // centre step
  // roof marker lamps above the windscreen
  for (let i = -2; i <= 2; i++)
    box(
      0.05,
      0.05,
      0.12,
      new THREE.MeshStandardMaterial({ color: 0xffa31a, emissive: 0xff9a1f, emissiveIntensity: 1.6 }),
      wsTop + 0.06,
      cabTop - 0.06,
      i * 0.32,
    );

  // cab sides: livery decal on the lower body, door line, handles, mirrors, steps, fenders, deflectors
  const cabLivery = (mirror: boolean) =>
    canvasTex(1024, 640, (g) => {
      g.clearRect(0, 0, 1024, 640);
      if (mirror) {
        g.translate(1024, 0);
        g.scale(-1, 1);
      }
      const grd = g.createLinearGradient(0, 0, 0, 640);
      grd.addColorStop(0, '#d9ab4a');
      grd.addColorStop(1, '#a87b1e');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(180, 640);
      g.lineTo(330, 640);
      g.lineTo(560, 0);
      g.lineTo(410, 0);
      g.fill();
      g.setTransform(1, 0, 0, 1, 0, 0);
      // door shut line
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 4;
      const x0 = mirror ? 1024 - 930 : 470;
      g.strokeRect(x0, 0, 460, 600);
    });
  const lowLen = frontLow - cabX0 - 0.1;
  for (const s of [1, -1]) {
    const dec = new THREE.Mesh(
      new THREE.PlaneGeometry(lowLen, beltY - cabY0 - 0.12),
      new THREE.MeshStandardMaterial({
        map: cabLivery(s < 0),
        transparent: true,
        roughness: 0.3,
        metalness: 0.3,
      }),
    );
    if (s < 0) dec.rotation.y = Math.PI;
    add(dec, cabX0 + lowLen / 2, (cabY0 + beltY) / 2 + 0.02, s * (W / 2 + 0.004)).castShadow = false;
    // handles
    box(0.18, 0.04, 0.04, chrome, 7.78, beltY - 0.3, s * (W / 2 + 0.02));
    box(0.04, 0.9, 0.04, chrome, 7.5, beltY + 0.4, s * (W / 2 + 0.03));
    // mirror arm and two-part head
    box(0.05, 0.05, 0.42, black, wsTop + 0.02, glassTop - 0.1, s * (W / 2 + 0.2));
    box(0.12, 0.5, 0.24, black, wsTop + 0.06, glassTop - 0.42, s * (W / 2 + 0.42), 0.04);
    box(0.12, 0.2, 0.24, black, wsTop + 0.06, glassTop - 0.82, s * (W / 2 + 0.42), 0.04);
    box(0.01, 0.44, 0.2, steelMat(0xdfe4ea, 0.02), wsTop - 0.005, glassTop - 0.42, s * (W / 2 + 0.42));
    // steps under the door
    box(0.55, 0.05, 0.3, alu, 7.85, 0.62, s * (W / 2 - 0.12));
    box(0.55, 0.05, 0.3, alu, 7.85, 0.92, s * (W / 2 - 0.12));
    // front fender over the steer axle
    const arc = new THREE.Shape();
    arc.absarc(0, 0, wheelR + 0.16, 0, Math.PI, false);
    arc.absarc(0, 0, wheelR + 0.08, Math.PI, 0, true);
    const arcGeo = new THREE.ExtrudeGeometry(arc, { depth: 0.42, bevelEnabled: false, curveSegments: 24 });
    add(new THREE.Mesh(arcGeo, black), 7.95, wheelR, s > 0 ? W / 2 - 0.44 : -W / 2 + 0.02);
    // side deflector closing the gap to the trailer
    const defl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, cabTop - 2.2), pearl);
    if (s < 0) defl.rotation.y = Math.PI;
    add(defl, cabX0 - 0.25, (cabTop + 2.2) / 2, s * (W / 2 - 0.01));
    // fuel tank, battery box, side skirt behind the cab
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.3, 32), alu);
    tank.rotation.z = Math.PI / 2;
    add(tank, 5.9, 0.72, s * (W / 2 - 0.42));
    box(0.6, 0.5, 0.5, black, 6.85, 0.75, s * (W / 2 - 0.35), 0.03);
    box(1.2, 0.12, 0.7, black, 4.55, 1.12, s * (W / 2 - 0.3));
  }
  // exhaust stack and air intake behind the cab
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 20), chrome);
  add(stack, cabX0 - 0.12, 2.6, -0.95);
  box(0.25, 1.2, 0.4, black, cabX0 - 0.13, 2.7, 0.9, 0.05);
  // air and power lines to the trailer
  for (const [z, col] of [
    [0.25, 0xc4302b],
    [0.05, 0xe0b31b],
    [-0.15, 0x111111],
  ] as const) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cabX0 - 0.05, 2.9, z),
      new THREE.Vector3(cabX0 - 0.35, 2.3, z + 0.05),
      new THREE.Vector3(5.95, 2.7, z),
    ]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 8), matte(col, 0.5)), 0, 0, 0);
  }
  // chassis rails, fifth wheel, air tanks
  box(5.2, 0.3, 0.9, black, 5.3, 0.9, 0);
  box(1.1, 0.12, 1.6, black, 4.8, 1.12, 0);

  /* wheels: tractor front 7.95, drive 4.55; trailer tri-axle */
  const tyreGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.3, -0.16),
      new THREE.Vector2(wheelR - 0.05, -0.16),
      new THREE.Vector2(wheelR, -0.11),
      new THREE.Vector2(wheelR, 0.11),
      new THREE.Vector2(wheelR - 0.05, 0.16),
      new THREE.Vector2(0.3, 0.16),
    ],
    40,
  );
  tyreGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.3, 28);
  rimGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.34, 16);
  hubGeo.rotateX(Math.PI / 2);
  const holeGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.31, 14);
  holeGeo.rotateX(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6);
  nutGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  for (const ax of [7.95, 4.55, -3.4, -4.75, -6.1])
    for (const s of [1, -1]) {
      const w = new THREE.Group();
      w.add(new THREE.Mesh(tyreGeo, rubber), new THREE.Mesh(rimGeo, alu), new THREE.Mesh(hubGeo, chrome));
      for (let i = 0; i < 6; i++) {
        const h = new THREE.Mesh(holeGeo, black);
        const a = (i / 6) * Math.PI * 2 + 0.26;
        h.position.set(Math.cos(a) * 0.245, Math.sin(a) * 0.245, 0);
        w.add(h);
      }
      for (let i = 0; i < 8; i++) {
        const n = new THREE.Mesh(nutGeo, chrome);
        n.position.set(Math.cos((i / 8) * Math.PI * 2) * 0.17, Math.sin((i / 8) * Math.PI * 2) * 0.17, 0);
        w.add(n);
      }
      w.traverse((o) => ((o as THREE.Mesh).castShadow = true));
      w.position.set(ax, wheelR, s * (W / 2 - 0.2));
      group.add(w);
      wheels.push(w);
    }
  // trailer mudguards
  for (const s of [1, -1]) box(4.3, 0.06, 0.45, black, -4.75, wheelR * 2 + 0.06, s * (W / 2 - 0.2));

  return { group, wheels, wheelR, doors, rearX, doorY: by, boxH };
}

/** A far city of plain blocks, to sit in the fog behind the site. */
export function skyline(seed: number, count: number, near: number, far: number, spanX: number) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const w = 8 + rnd() * 22;
    const h = 10 + rnd() * rnd() * 70;
    const d = 8 + rnd() * 18;
    geos.push(block(w, h, d, (rnd() - 0.5) * spanX, h / 2, -(near + rnd() * (far - near))));
  }
  const m = new THREE.Mesh(mergeGeometries(geos), matte(0xb9bdc3, 0.95));
  return m;
}
