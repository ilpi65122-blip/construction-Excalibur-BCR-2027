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
  const rubber = matte(0x121315, 0.9);
  const black = matte(0x0d0e10, 0.7);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff4dc,
    emissiveIntensity: 2.2,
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
    box(0.12, 1.0, 0.12, alu, 2.8, 0.55, s * 0.85);
    // tail lights
    box(0.05, 0.16, 0.5, tailMat, rearX - 0.02, 0.95, s * 0.95);
  }

  // reflective contour marking (red/white, as on real EU trailers) and amber side markers
  const contour = canvasTex(1024, 8, (g) => {
    for (let x = 0; x < 1024; x += 64) {
      g.fillStyle = '#d8dde2';
      g.fillRect(x, 0, 32, 8);
      g.fillStyle = '#c01818';
      g.fillRect(x + 32, 0, 32, 8);
    }
  });
  contour.wrapS = THREE.RepeatWrapping;
  contour.repeat.set(14, 1);
  const contourMat = new THREE.MeshStandardMaterial({ map: contour, roughness: 0.3, metalness: 0.2 });
  for (const s of [1, -1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.3, 0.05), contourMat);
    if (s < 0) strip.rotation.y = Math.PI;
    add(strip, bx, deckY + 0.16, s * (W / 2 + 0.006)).castShadow = false;
    for (let i = 0; i < 6; i++)
      box(
        0.08,
        0.05,
        0.02,
        tailMat.clone(),
        rearX + 1.2 + i * 2.2,
        deckY - 0.04,
        s * (W / 2 + 0.01),
      ).material = new THREE.MeshStandardMaterial({
        color: 0x5a3300,
        emissive: 0xffa200,
        emissiveIntensity: 1.2,
      });
    // side underrun guard: two aluminium rails between the landing legs and the axles
    box(5.4, 0.08, 0.05, alu, -0.2, 0.62, s * (W / 2 - 0.06));
    box(5.4, 0.08, 0.05, alu, -0.2, 0.92, s * (W / 2 - 0.06));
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

  /* tractor unit (WEB-0020): a real cab silhouette — raked screen, rounded roof, recessed grille,
     light clusters, visor, mirrors, aero skirts — instead of a box */
  const cabX0 = 6.5;
  const cabD = 2.3;
  const cabY0 = 1.15;
  const cabH = 2.85;
  const fx = cabX0 + cabD; // front face, 8.8
  const top = cabY0 + cabH; // 4.0
  const bev = 0.09;
  // side profile in (x, y), extruded across the width
  // the bevel grows the shape by `bev` on every side, so draw it `bev` inside the real outline
  const X0 = cabX0 + bev;
  const X1 = fx - bev;
  const Y0 = cabY0 + bev;
  const Y1 = top - bev;
  const prof = new THREE.Shape();
  prof.moveTo(X0, Y0);
  prof.lineTo(X0, Y1 - 0.12);
  prof.quadraticCurveTo(X0, Y1, X0 + 0.14, Y1);
  prof.lineTo(X1 - 0.42, Y1);
  prof.quadraticCurveTo(X1 - 0.12, Y1, X1 - 0.08, Y1 - 0.3); // rounded roof edge into the screen
  prof.lineTo(X1 - 0.02, cabY0 + 1.35); // raked windscreen
  prof.lineTo(X1 + 0.02, Y0 + 0.3);
  prof.quadraticCurveTo(X1 + 0.04, Y0, X1 - 0.12, Y0);
  prof.lineTo(X0, Y0);
  const cabGeo = new THREE.ExtrudeGeometry(prof, {
    depth: W - bev * 2,
    bevelEnabled: true,
    bevelThickness: bev,
    bevelSize: bev,
    bevelSegments: 4,
    curveSegments: 10,
  });
  cabGeo.translate(0, 0, -(W - bev * 2) / 2);
  const cabPaint = new THREE.MeshPhysicalMaterial({
    color: 0x24282f,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  add(new THREE.Mesh(cabGeo, cabPaint), 0, 0, 0);

  // side livery decal: gold blade, door shut lines, handle, step lights
  const cabSide = (mirror: boolean) =>
    new THREE.MeshPhysicalMaterial({
      map: canvasTex(512, 520, (g) => {
        g.clearRect(0, 0, 512, 520);
        if (mirror) {
          g.translate(512, 0);
          g.scale(-1, 1);
        }
        const grd = g.createLinearGradient(0, 0, 0, 520);
        grd.addColorStop(0, '#d9ab4a');
        grd.addColorStop(1, '#a87b1e');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(250, 520);
        g.lineTo(340, 520);
        g.lineTo(150, 0);
        g.lineTo(60, 0);
        g.fill();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.lineWidth = 3;
        const dx = mirror ? 40 : 172;
        g.beginPath();
        g.roundRect(dx, 30, 300, 470, 18);
        g.stroke();
        g.fillStyle = 'rgba(200,205,212,0.85)';
        g.fillRect(mirror ? 300 : 192, 300, 34, 9);
      }),
      transparent: true,
      roughness: 0.25,
      metalness: 0.4,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });
  const tinted = new THREE.MeshPhysicalMaterial({
    color: 0x1a222c,
    roughness: 0.02,
    metalness: 0.6,
    clearcoat: 1,
    envMapIntensity: 2.2,
  });
  for (const s of [1, -1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.95), cabSide(s < 0));
    if (s < 0) decal.rotation.y = Math.PI;
    add(decal, cabX0 + 1.08, cabY0 + 1.02, s * (W / 2 + 0.004)).castShadow = false;
    // door window with a sloped front edge, and a small quarter window behind it
    const win = new THREE.Shape();
    win.moveTo(0, 0);
    win.lineTo(1.0, 0);
    win.lineTo(1.12, 0.78);
    win.lineTo(0.06, 0.78);
    win.quadraticCurveTo(0, 0.78, 0, 0.7);
    win.lineTo(0, 0);
    const wg = new THREE.ShapeGeometry(win);
    const wm = new THREE.Mesh(wg, tinted);
    if (s < 0) {
      wm.rotation.y = Math.PI;
      wm.position.set(fx - 0.12, cabY0 + 1.78, -(W / 2 + 0.006));
    } else wm.position.set(fx - 1.24, cabY0 + 1.78, W / 2 + 0.006);
    group.add(wm);
    box(0.32, 0.6, 0.01, tinted, cabX0 + 0.42, cabY0 + 2.12, s * (W / 2 + 0.006));
    // mirror: arm, rounded housing, wide-angle under it
    box(0.05, 0.05, 0.42, black, fx - 0.02, top - 0.5, s * (W / 2 + 0.18));
    box(0.14, 0.58, 0.24, cabPaint, fx + 0.02, top - 0.82, s * (W / 2 + 0.4), 0.06);
    box(0.12, 0.22, 0.2, cabPaint, fx + 0.02, top - 1.28, s * (W / 2 + 0.38), 0.05);
    // two steps under the door, chrome grab handle beside it
    box(0.5, 0.05, 0.3, alu, cabX0 + 1.3, 0.62, s * (W / 2 - 0.12));
    box(0.5, 0.05, 0.3, alu, cabX0 + 1.3, 0.94, s * (W / 2 - 0.12));
    const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 10), chrome);
    add(grab, fx - 0.16, cabY0 + 1.2, s * (W / 2 + 0.03));
    // front mudguard over the steer wheel and the chassis skirt to the drive axle
    box(1.3, 0.05, 0.5, black, 7.95, wheelR * 2 + 0.08, s * (W / 2 - 0.22));
    box(1.6, 0.62, 0.04, cabPaint, 6.15, 0.78, s * (W / 2 - 0.06), 0.02);
    // chrome fuel tank with two straps, behind the skirt line
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 32), chrome);
    tank.rotation.z = Math.PI / 2;
    add(tank, 5.5, 0.72, s * (W / 2 - 0.38));
    for (const tx of [5.15, 5.85]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.015, 6, 32), black);
      strap.rotation.y = Math.PI / 2;
      add(strap, tx, 0.72, s * (W / 2 - 0.38));
    }
    // amber side marker on the cab corner
    box(
      0.08,
      0.05,
      0.02,
      new THREE.MeshStandardMaterial({ color: 0x5a3300, emissive: 0xffa200, emissiveIntensity: 1.4 }),
      fx - 0.3,
      cabY0 + 0.15,
      s * (W / 2 + 0.01),
    );
  }

  // windscreen: one tinted pane following the rake, with a black frit border
  const screenH = top - 0.3 - (cabY0 + 1.35);
  const rake = Math.atan2(0.06, screenH);
  const frit = new THREE.Mesh(new THREE.PlaneGeometry(screenH + 0.12, W - 0.16), black);
  frit.rotation.set(0, Math.PI / 2, 0);
  frit.rotateX(0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(screenH, W - 0.34), glassMat());
  for (const [m, off] of [
    [frit, 0.01],
    [screen, 0.016],
  ] as [THREE.Mesh, number][]) {
    m.rotation.set(0, Math.PI / 2, Math.PI / 2 - rake);
    add(m, fx - 0.05 + off, cabY0 + 1.35 + screenH / 2, 0).castShadow = false;
  }
  // wipers parked at the bottom of the screen
  for (const z of [-0.45, 0.55]) {
    const wiper = box(0.03, 0.03, 0.9, black, fx + 0.0, cabY0 + 1.4, z);
    wiper.rotation.x = 0.12;
  }
  // sun visor
  const visor = box(0.36, 0.05, W - 0.14, cabPaint, fx - 0.02, top - 0.24, 0, 0.02);
  visor.rotation.z = -0.18;

  // recessed grille: black backing, chrome slats, gold accent bar, wordmark above
  const fface = (w: number, h: number, mat: THREE.Material, y: number, z = 0, dx = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    p.rotation.y = Math.PI / 2;
    return add(p, fx + 0.03 + dx, y, z);
  };
  fface(1.7, 0.95, black, cabY0 + 0.78);
  for (let i = 0; i < 6; i++) box(0.04, 0.06, 1.62, chrome, fx + 0.05, cabY0 + 0.42 + i * 0.15, 0, 0.02);
  box(0.05, 0.05, 1.7, goldPaint, fx + 0.07, cabY0 + 1.3, 0, 0.02);
  const markTex = canvasTex(1024, 180, (g) => {
    g.clearRect(0, 0, 1024, 180);
    g.drawImage(markImg, 0, 0, 1024, (1024 * 199) / 1178);
  });
  fface(
    1.2,
    0.2,
    new THREE.MeshBasicMaterial({ map: markTex, transparent: true }),
    cabY0 + 1.5,
    0,
    0.01,
  ).castShadow = false;

  // headlight clusters: dark housing, bright lens, LED day-running strip
  const led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 3 });
  for (const sz of [1, -1]) {
    box(0.12, 0.3, 0.52, black, fx + 0.04, cabY0 + 0.32, sz * 0.96, 0.05);
    box(0.06, 0.18, 0.2, lampMat, fx + 0.09, cabY0 + 0.34, sz * 1.04, 0.03);
    box(0.06, 0.12, 0.14, lampMat, fx + 0.09, cabY0 + 0.34, sz * 0.82, 0.03);
    box(0.03, 0.025, 0.46, led, fx + 0.11, cabY0 + 0.45, sz * 0.96);
    // fog light in the bumper
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 20), lampMat);
    fog.rotation.z = Math.PI / 2;
    add(fog, fx + 0.12, 0.82, sz * 0.95);
  }
  // lower fascia between the steer wheels, closing the gap down to the bumper
  box(0.5, 0.4, W - 0.78, cabPaint, fx - 0.24, 1.02, 0, 0.04);
  // bumper with a step and tow eye, and roof marker lights + beacon
  box(0.3, 0.46, W + 0.02, cabPaint, fx - 0.02, 0.86, 0, 0.08);
  box(0.2, 0.05, 0.9, alu, fx + 0.1, 0.64, 0);
  const amber = new THREE.MeshStandardMaterial({
    color: 0x5a3300,
    emissive: 0xffa200,
    emissiveIntensity: 1.2,
  });
  for (let i = -2; i <= 2; i++) box(0.05, 0.05, 0.1, amber, fx - 0.2, top + 0.025, i * 0.42);
  for (const sz of [1, -1]) {
    const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.5, 12), chrome);
    horn.rotation.z = Math.PI / 2;
    add(horn, cabX0 + 0.9, top + 0.06, sz * 0.5);
  }

  // chassis rails, fifth wheel, air tanks, exhaust stack behind the cab
  box(5.2, 0.3, 0.9, black, 5.3, 0.9, 0);
  box(1.1, 0.12, 1.6, black, 4.8, 1.12, 0);
  for (const sz of [1, -1]) {
    const air = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 16), alu);
    air.rotation.z = Math.PI / 2;
    add(air, 6.0, 1.0, sz * 0.62);
  }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 16), chrome);
  add(stack, cabX0 - 0.15, 2.6, W / 2 - 0.25);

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
  const rimGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.12),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.2, 0.06),
      new THREE.Vector2(0.27, 0.05),
      new THREE.Vector2(0.31, 0.13),
      new THREE.Vector2(0.31, -0.14),
      new THREE.Vector2(0.0, -0.14),
    ],
    40,
  );
  rimGeo.rotateX(Math.PI / 2);
  const tread = ribNormal(90);
  tread.wrapS = THREE.RepeatWrapping;
  rubber.normalMap = tread;
  rubber.normalScale = new THREE.Vector2(0.8, 0.8);
  const hubGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.34, 16);
  hubGeo.rotateX(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6);
  nutGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  for (const ax of [7.95, 4.55, -3.4, -4.75, -6.1])
    for (const s of [1, -1]) {
      const w = new THREE.Group();
      w.add(new THREE.Mesh(tyreGeo, rubber), new THREE.Mesh(rimGeo, chrome), new THREE.Mesh(hubGeo, alu));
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
