/**
 * Full tier only (R-T1): the S1 crane scene in real 3D with Three.js, loaded after first paint (R-P1).
 * Same maths as the SVG version (src/lib/story.ts); the SVG stays in the page for screen readers and as the fallback.
 */
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import wordmark from '../assets/brand/excalibur-bcr-wordmark-colour.svg?raw';
import { liftState, swing } from '../lib/story';
import { shouldDropToLite } from '../lib/tier';
import { claimSlot } from './gl-slot';

const INK = 0x15171b;
const GOLD = 0xa87b1e;
const JIB_Y = -470;
const I_CX = 528.7;
const I_TOP = 48.2;

export function mount3d(section: HTMLElement): void {
  const svg = section.querySelector<SVGSVGElement>('svg.scene');
  if (!svg) return;
  const LIFT = Number(section.dataset.lift);
  const box = svg.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.className = 'scene3d';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none' });
  const stage = svg.parentElement!;
  stage.style.position = 'relative';
  stage.appendChild(canvas);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.remove();
    return; // stays on the SVG scene
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, box.width / box.height, 10, 8000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc4, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-600, 900, 1400);
  scene.add(sun);

  const ink = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.55, metalness: 0.2 });
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.75 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.5, metalness: 0.6 });

  // World units = SVG units; flip Y so SVG y-down becomes 3D y-up.
  const world = new THREE.Group();
  world.scale.set(1, -1, 1);
  scene.add(world);

  const extrude = (paths: ReturnType<SVGLoader['parse']>['paths'], mat: THREE.Material, depth: number) => {
    const g = new THREE.Group();
    for (const p of paths) {
      for (const shape of p.toShapes()) {
        const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
        geo.translate(0, 0, -depth / 2);
        g.add(new THREE.Mesh(geo, mat));
      }
    }
    return g;
  };
  const parsed = new SVGLoader().parse(wordmark);
  const isGold = (p: (typeof parsed.paths)[number]) =>
    String((p.userData as { style?: { fill?: string } } | undefined)?.style?.fill ?? '').toUpperCase() ===
    '#A87B1E';
  const letters = extrude(
    parsed.paths.filter((p) => !isGold(p)),
    ink,
    26,
  );
  const iObj = extrude(parsed.paths.filter(isGold), gold, 30);
  // ExtrudeGeometry faces point the wrong way after the Y flip; render both sides.
  [ink, gold].forEach((m) => (m.side = THREE.DoubleSide));
  world.add(letters);

  const beam = (x: number, y: number, w: number, h: number, d = 16, mat: THREE.Material = steel) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x + w / 2, y + h / 2, 0);
    world.add(m);
    return m;
  };
  // Crane: mast, jib, counter-jib, ties, weights, trolley.
  beam(1210, JIB_Y, 6, 199 - JIB_Y, 44);
  beam(1248, JIB_Y, 6, 199 - JIB_Y, 44);
  for (let y = JIB_Y; y < 199; y += 30) beam(1210, y, 44, 4, 44);
  beam(120, JIB_Y, 1170, 5, 22);
  beam(120, JIB_Y + 22, 1170, 5, 22);
  for (let x = 120; x < 1290; x += 30) beam(x, JIB_Y, 4, 26, 22);
  beam(1166, JIB_Y + 26, 44, 40, 40, ink);
  beam(1240, JIB_Y + 26, 50, 40, 40, ink);
  const tie = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, len, 6), steel);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
    world.add(m);
  };
  tie(1232, JIB_Y - 70, 180, JIB_Y);
  tie(1232, JIB_Y - 70, 1290, JIB_Y);
  beam(1229, JIB_Y - 70, 6, 70, 6);
  beam(I_CX - 22, JIB_Y + 26, 44, 14, 30, ink);

  // Swinging load: cable + hook + I, pivoting at the trolley.
  const pivot = new THREE.Group();
  pivot.position.set(I_CX, JIB_Y + 40, 0);
  world.add(pivot);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1, 6), steel);
  const hook = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 14), ink);
  const hookBar = new THREE.Mesh(new THREE.TorusGeometry(7, 2.5, 6, 16, Math.PI * 1.4), ink);
  hookBar.position.y = 14;
  hook.add(block, hookBar);
  iObj.position.set(-I_CX, -(JIB_Y + 40), 0); // I geometry is in wordmark coordinates
  const iHolder = new THREE.Group();
  iHolder.add(iObj);
  pivot.add(cable, hook, iHolder);

  let progress = Number(section.dataset.progress ?? 0);
  section.addEventListener('story:progress', (e) => {
    progress = (e as CustomEvent<number>).detail;
  });

  const resize = () => {
    const r = svg.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    Object.assign(canvas.style, {
      left: `${r.left - s.left}px`,
      top: `${r.top - s.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  // Frame the SVG viewBox (0 -560 1300 760): centre (650, -180), half-height 380.
  const target = new THREE.Vector3(650, 180, 0);
  const dist = 380 / Math.tan(THREE.MathUtils.degToRad(14));

  // R-M1: draw only while this section holds the one WebGL slot; otherwise show the SVG crane.
  let visible = false;
  const release = claimSlot(section, (on) => {
    visible = on;
    canvas.style.visibility = on ? 'visible' : 'hidden';
    if (!on) svg.style.opacity = '1';
  });
  const slow: number[] = [];
  let last = performance.now();
  let started = false;

  const frame = (now: number) => {
    const dt = now - last;
    last = now;
    if (!visible) started = false; // the first frame after a pause is not a slow frame
    if (visible && !document.hidden) {
      if (started) {
        slow.push(dt);
        if (slow.length > 120) slow.shift();
        if (shouldDropToLite(slow)) return teardown(); // R-M1: back to the SVG version for this visit
      }
      started = true;
      const s = liftState(progress, LIFT);
      const hookY = I_TOP - 18 + s.hookOffset - (JIB_Y + 40);
      cable.scale.y = Math.max(1, hookY - 6);
      cable.position.y = (hookY - 6) / 2;
      hook.position.y = hookY - 12;
      iHolder.position.y = -s.iLift;
      pivot.rotation.z = swing(now / 1000);
      const orbit = THREE.MathUtils.degToRad(-7 + progress * 12);
      camera.position.set(
        target.x + Math.sin(orbit) * dist,
        target.y + 50 - progress * 30,
        Math.cos(orbit) * dist,
      );
      camera.lookAt(target);
      renderer.render(scene, camera);
      svg.style.opacity = '0';
    }
    raf = requestAnimationFrame(frame);
  };
  let raf = requestAnimationFrame(frame);

  function teardown() {
    cancelAnimationFrame(raf);
    release();
    window.removeEventListener('resize', resize);
    renderer.dispose();
    canvas.remove();
    svg!.style.opacity = '1';
    document.documentElement.dataset.tier = 'lite';
  }
}
