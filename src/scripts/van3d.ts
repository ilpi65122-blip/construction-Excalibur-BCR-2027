/**
 * WEB-0010, full tier only (R-T1): the S2 work van in real 3D, and S3 "into the van": the camera swings
 * behind it, the rear doors open (0 → 110°) and it flies in until the screen is dark.
 * One canvas serves both sections and moves to whichever is on screen; it shares the single WebGL slot
 * with the S1 crane (R-M1). The SVG van and the CSS doors stay in the page as the lite version.
 * Our own van: plain body, gold stripe, the wordmark on the side (no other brand's livery, BRIEF).
 */
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import wordmark from '../assets/brand/excalibur-bcr-wordmark-colour.svg?raw';
import { doorDeg, portalCamera, vanDrive, wheelDeg } from '../lib/story';
import { shouldDropToLite } from '../lib/tier';
import { claimSlot } from './gl-slot';
import { metal, paint, realLook, rubber, shadowFloor, shadowSun, tinted } from './gl-look';

const INK = 0x15171b;
const GOLD = 0xa87b1e;
const BODY = 0xf4f5f7;
/** Van size in world units (the 2D van's viewBox units): length 810, width 300; ground at y = 0. */
const LEN = 810;
const WID = 300;
const REAR_X = -LEN / 2;
const WHEEL_R = 52;

export function mountVan(s2: HTMLElement, s3: HTMLElement): void {
  const s2Top = s2.querySelector<HTMLElement>('.s2-top');
  if (!s2Top) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'van3d';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  });

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return; // the SVG van and CSS doors stay
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 9000);
  realLook(renderer, scene, 0.95);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0a8, 0.6));
  const sun = shadowSun(0xfff3e0, 2.6, { x: 900, y: 1600, z: 1100 }, 1400);
  scene.add(sun, sun.target);
  const floor = shadowFloor(6000);
  scene.add(floor);

  const mat = (color: number, rough = 0.5, metal = 0.1) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const body = paint(BODY, 0.3);
  const ink = mat(INK, 0.55, 0.2);
  const gold = metal(GOLD, 0.3);
  const glass = tinted();
  const tyre = rubber();
  const rim = metal(0xb4b9c0, 0.25);
  const dark = new THREE.MeshBasicMaterial({ color: 0x050608 });

  const van = new THREE.Group();
  scene.add(van);

  // Body: the 2D van's side profile, extruded across its width (SVG y-down → y-up, ground at svg y 362).
  const P = (x: number, y: number) => new THREE.Vector2(x - 445, 362 - y);
  const profile = new THREE.Shape();
  profile.moveTo(P(40, 300).x, P(40, 300).y);
  profile.lineTo(P(40, 120).x, P(40, 120).y);
  profile.quadraticCurveTo(P(40, 90).x, P(40, 90).y, P(70, 90).x, P(70, 90).y);
  profile.lineTo(P(560, 90).x, P(560, 90).y);
  profile.lineTo(P(690, 170).x, P(690, 170).y);
  profile.lineTo(P(820, 200).x, P(820, 200).y);
  profile.quadraticCurveTo(P(850, 208).x, P(850, 208).y, P(850, 240).x, P(850, 240).y);
  profile.lineTo(P(850, 300).x, P(850, 300).y);
  profile.closePath();
  const shell = new THREE.ExtrudeGeometry(profile, {
    depth: WID,
    bevelEnabled: true,
    bevelSize: 10,
    bevelThickness: 10,
    bevelSegments: 6,
    curveSegments: 24,
  });
  shell.translate(0, 0, -WID / 2);
  van.add(new THREE.Mesh(shell, body));

  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    van.add(b);
    return b;
  };
  // Gold stripe both sides, bumper, side windows of the cab, windscreen.
  // Gold stripe both sides; bumper.
  for (const side of [1, -1]) box(LEN, 26, 4, gold, 0, 362 - 245, side * (WID / 2 + 13));
  box(LEN + 30, 18, WID + 34, ink, 0, 362 - 301, 0);
  // Cab side windows: the 2D van's triangle (580,104)-(672,168)-(580,168), on both sides.
  const tri = new THREE.Shape([P(584, 110), P(664, 166), P(584, 166)]);
  for (const side of [1, -1]) {
    const w = new THREE.Mesh(new THREE.ShapeGeometry(tri), glass);
    w.position.z = side * (WID / 2 + 11);
    van.add(w);
  }
  // Windscreen along the slope (560,90)-(690,170), lifted a little off the body.
  const slope = Math.atan2(80, 130);
  const ws = new THREE.Group();
  ws.position.set(P(625, 130).x, P(625, 130).y, 0);
  ws.rotation.z = -slope;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(120, WID - 70), glass);
  pane.rotation.x = -Math.PI / 2;
  pane.position.y = 12;
  ws.add(pane);
  van.add(ws);

  // Wordmark on the street side (+z), flat and slightly raised.
  const parsed = new SVGLoader().parse(wordmark);
  const logo = new THREE.Group();
  for (const p of parsed.paths) {
    const fill = String(
      (p.userData as { style?: { fill?: string } } | undefined)?.style?.fill ?? '',
    ).toUpperCase();
    for (const shape of p.toShapes()) {
      const g = new THREE.ShapeGeometry(shape);
      logo.add(new THREE.Mesh(g, fill === '#A87B1E' ? gold : ink));
    }
  }
  logo.scale.set(0.36, -0.36, 0.36);
  logo.position.set(P(110, 0).x, 362 - 130, WID / 2 + 11);
  van.add(logo);

  // Wheels: four, turned by distance ÷ radius.
  const wheels: THREE.Group[] = [];
  for (const wx of [190, 700])
    for (const side of [1, -1]) {
      const w = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 40, 48), tyre);
      t.rotation.x = Math.PI / 2;
      const r = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 42, 20), rim);
      r.rotation.x = Math.PI / 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(48, 8, 44), ink);
      w.add(t, r, spoke);
      w.position.set(P(wx, 0).x, WHEEL_R, side * (WID / 2 - 10));
      van.add(w);
      wheels.push(w);
    }

  // Rear: a dark opening behind two doors hinged at the outer edges.
  const doorH = 362 - 125 - (362 - 298);
  const doorY = (362 - 298 + 362 - 125) / 2;
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(WID - 30, doorH - 10), dark);
  hole.position.set(REAR_X - 11, doorY, 0);
  hole.rotation.y = -Math.PI / 2;
  van.add(hole);
  // cargo space only: rear doors to behind the cab (svg x 560), so it never pokes through the bonnet
  const cargoEnd = P(540, 0).x;
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(cargoEnd - (REAR_X + 10), doorH - 10, WID - 30), dark);
  tunnel.material = dark.clone();
  (tunnel.material as THREE.MeshBasicMaterial).side = THREE.BackSide;
  tunnel.position.set((cargoEnd + REAR_X + 10) / 2, doorY, 0);
  van.add(tunnel);
  const doors = [1, -1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(REAR_X - 13, doorY, side * (WID / 2));
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(6, doorH, WID / 2 - 2), body);
    leaf.position.z = -side * (WID / 4);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(8, 26, WID / 2 - 2), gold);
    stripe.position.set(0, 362 - 245 - doorY, -side * (WID / 4));
    hinge.add(leaf, stripe);
    van.add(hinge);
    return { hinge, side };
  });

  van.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material !== dark) o.castShadow = true;
  });

  // State from the two sections' scroll progress (dispatched by home.ts).
  let p2 = Number(s2.dataset.progress ?? 0);
  let p3 = Number(s3.dataset.progress ?? 0);
  s2.addEventListener('story:progress', (e) => (p2 = (e as CustomEvent<number>).detail));
  s3.addEventListener('story:progress', (e) => (p3 = (e as CustomEvent<number>).detail));

  let host: HTMLElement | null = null;
  let fit = 1;
  const size = () => {
    if (!host) return;
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    // Narrow screens: step back until the van (plus its drive) fits the width, not only the height.
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    fit = Math.max(1, (LEN * 0.75) / (halfH * camera.aspect) / 1750);
  };
  const show = (on: boolean, where: HTMLElement) => {
    const sec = where === s3 ? s3 : s2;
    if (on) {
      host = where === s3 ? s3 : s2Top;
      host.appendChild(canvas);
      sec.dataset.webgl = 'on'; // CSS hides the SVG van / CSS doors while the 3D one draws
      size();
    } else {
      delete sec.dataset.webgl;
      if (host === (where === s3 ? s3 : s2Top)) {
        canvas.remove();
        host = null;
      }
    }
  };
  const release = [claimSlot(s2, (on) => show(on, s2)), claimSlot(s3, (on) => show(on, s3))];
  window.addEventListener('resize', size);

  const slow: number[] = [];
  let last = performance.now();
  let raf = 0;
  let started = false;
  const target = new THREE.Vector3();
  const frame = (now: number) => {
    const dt = now - last;
    last = now;
    if (!host || document.hidden)
      started = false; // the first frame after a pause is not a slow frame
    else {
      if (started) {
        slow.push(dt);
        if (slow.length > 120) slow.shift();
        if (shouldDropToLite(slow)) return teardown(); // R-M1: back to the SVG van and CSS doors
      }
      started = true;
      if (host === s2Top) {
        // S2: side view, the van drives across; wheels turn by distance ÷ radius.
        const x = vanDrive(p2, 700);
        van.position.x = x;
        const turn = THREE.MathUtils.degToRad(wheelDeg(x + 350, WHEEL_R));
        wheels.forEach((w) => (w.rotation.z = -turn));
        doors.forEach((d) => (d.hinge.rotation.y = 0));
        const a = THREE.MathUtils.degToRad(20 + p2 * 8);
        target.set(x * 0.6, 170, 0);
        camera.position.set(target.x + Math.sin(-a) * 1750 * fit, 360, Math.cos(a) * 1750 * fit);
        camera.lookAt(target);
      } else {
        // S3: behind the van, doors open, fly in until dark.
        van.position.x = vanDrive(1, 700);
        const c = portalCamera(p3);
        const deg = doorDeg(p3);
        doors.forEach((d) => (d.hinge.rotation.y = d.side * THREE.MathUtils.degToRad(deg)));
        const a = THREE.MathUtils.degToRad(c.angleDeg);
        const rear = new THREE.Vector3(van.position.x + REAR_X, doorY, 0);
        // step back on narrow screens while far away, none of it once at the doors (no jump)
        const k = 1 + (fit - 1) * ((c.dist - 40) / 1460);
        const back = c.dist * k + 300 * (1 - Math.sin(a)) * fit;
        camera.position.set(rear.x - Math.sin(a) * back, doorY + 60 * (1 - c.dark), Math.cos(a) * back);
        target.set(rear.x + 400 * c.dark, doorY, 0);
        camera.lookAt(target);
        canvas.style.opacity = String(1 - c.dark);
      }
      if (host === s2Top) canvas.style.opacity = '1';
      floor.position.x = van.position.x;
      sun.position.set(van.position.x + 900, 1600, 1100);
      sun.target.position.set(van.position.x, 0, 0);
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  function teardown() {
    cancelAnimationFrame(raf);
    release.forEach((r) => r());
    window.removeEventListener('resize', size);
    renderer.dispose();
    canvas.remove();
    delete s2.dataset.webgl;
    delete s3.dataset.webgl;
  }
}
