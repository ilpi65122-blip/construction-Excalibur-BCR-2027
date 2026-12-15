/**
 * WEB-0019, full tier only (R-T1): one 3D scene behind the first three sections, like the reference video.
 *   S1 the crane holds the I of our name on its hook; scrolling lowers it out of the word
 *      (cable length = lerp(short, long, p)); the load swings, rotation.z = sin(t·2)·0.03.
 *   S2 the camera comes down to the road; our truck drives in the top half while the page slides
 *      sideways below it; wheels turn by distance ÷ radius.
 *   S3 the camera swings behind the truck, the rear doors open to 110° and it flies into the dark box.
 * The SVG crane / truck and the CSS doors stay in the page for the lite and static tiers and as fallback.
 */
import * as THREE from 'three';
import wordmark from '../assets/brand/excalibur-bcr-wordmark-colour.svg?raw';
import wordmarkOnDark from '../assets/brand/excalibur-bcr-wordmark-colour-on-dark.svg?raw';
import iObject from '../assets/brand/excalibur-bcr-i-object.svg?raw';
import { cableLength, clamp01, doorDeg, lerp, portalCamera, span, swing } from '../lib/story';
import { shouldDropToLite } from '../lib/tier';
import { buildCrane, buildTruck, buildWordmark, filmLook, groundTex, skyline, sunLight } from './gl-kit';

const BG = 0xe6e8eb;
const WORD_SCALE = 0.045; // svg units → metres: the name is ~49 m wide
const WORD_Y = 17;
const WORD_DEPTH = 1.1;
const CRANE_X = -27;
const MAST_H = 31.4;
const SLING_H = 1.8;
const HOOK_PT = -1.35; // the hook's seat below the hook block's origin
const LANE_Z = 5.5;
const I_LOW = 7.5; // where the I's top ends, metres above the ground

const ease = (t: number) => t * t * (3 - 2 * t);

export async function mountIntro(intro: HTMLElement, s1: HTMLElement, s2: HTMLElement, s3: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'intro3d';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return false;
  }
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 45, 260);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 900);
  await filmLook(renderer, scene, 1.05);
  scene.add(new THREE.HemisphereLight(0xf4f6fa, 0xb5b0a6, 0.7));
  const sun = sunLight(0xfff1dc, 2.4, 26);
  scene.add(sun, sun.target);

  // ground: light site concrete running into the fog; a darker yard strip for the truck
  const gtex = groundTex('#c9cbcd', true);
  gtex.repeat.set(120, 120);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200),
    new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.92 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const atex = groundTex('#7d8085', false);
  atex.repeat.set(160, 2);
  const lane = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 9),
    new THREE.MeshStandardMaterial({ map: atex, roughness: 0.85 }),
  );
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, 0.01, LANE_Z);
  lane.receiveShadow = true;
  scene.add(lane);
  scene.add(skyline(7, 80, 150, 340, 900));
  // two far cranes in the fog, like a city full of sites
  for (const [x, z, s] of [
    [70, -150, 1.2],
    [-110, -210, 1.4],
  ]) {
    const far = buildCrane({ mastH: 38, jib: 40, counterJib: 12, detail: false });
    far.group.position.set(x, 0, z);
    far.group.scale.setScalar(s);
    far.group.rotation.y = x > 0 ? 2.6 : 0.3;
    scene.add(far.group);
  }

  // our name, the crane, the I on the hook
  const word = buildWordmark(wordmark, WORD_SCALE, WORD_DEPTH);
  const wordG = new THREE.Group();
  wordG.position.set(0, WORD_Y, 0);
  wordG.add(word.letters);
  scene.add(wordG);
  const iPivot = word.pivot.clone().add(wordG.position); // world: top centre of the I in the word

  const crane = buildCrane({ mastH: MAST_H, jib: 44, counterJib: 12 });
  crane.group.position.set(CRANE_X, 0, 0);
  crane.trolley.position.x = iPivot.x - CRANE_X;
  scene.add(crane.group);
  const trolleyY = crane.jibY - 0.1 - 0.2; // swing pivot height (crane-local = world, ground at 0)
  const dropShort = trolleyY - 0.45 + HOOK_PT - SLING_H - iPivot.y;
  const dropLong = dropShort + (iPivot.y - I_LOW);
  // the I hangs under the hook on four slings
  const load = new THREE.Group();
  load.position.y = HOOK_PT - SLING_H;
  word.beamHolder.position.set(0, 0, 0);
  load.add(word.beamHolder);
  crane.hookBlock.add(load);
  const slingMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.6, metalness: 0.4 });
  const fz = (WORD_DEPTH * 1.6) / 2 - 0.05;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const a = new THREE.Vector3(0, HOOK_PT, 0);
      const b = new THREE.Vector3(sx * (word.flange - 0.1), HOOK_PT - SLING_H, sz * fz);
      const d = b.clone().sub(a);
      const g = new THREE.CylinderGeometry(0.018, 0.018, d.length(), 5);
      const m = new THREE.Mesh(g, slingMat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      crane.hookBlock.add(m);
    }

  const truck = await buildTruck(wordmarkOnDark, iObject);
  truck.group.position.z = LANE_Z;
  scene.add(truck.group);

  // fixed canvas behind the three sections
  intro.prepend(canvas);
  intro.dataset.webgl = 'on';

  let w = 1;
  let h = 1;
  const size = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  size();
  window.addEventListener('resize', size);

  const prog = (el: HTMLElement) => Number(el.dataset.progress ?? 0);
  /** 0 when `el`'s top is at the bottom of the screen, 1 when it reaches the top. */
  const enter = (el: HTMLElement) => clamp01(1 - el.getBoundingClientRect().top / h);

  const keep = (window as unknown as { __excKeep3d?: boolean }).__excKeep3d === true;
  const slow: number[] = [];
  let last = performance.now();
  let started = false;
  let raf = 0;
  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(intro);

  const camPos = new THREE.Vector3();
  const camTgt = new THREE.Vector3();
  const tmpP = new THREE.Vector3();
  const tmpT = new THREE.Vector3();
  const blackout = s3.querySelector<HTMLElement>('.s3-dark');

  const frame = (now: number) => {
    const dt = now - last;
    last = now;
    if (!visible || document.hidden) {
      started = false;
      canvas.style.visibility = 'hidden';
    } else {
      canvas.style.visibility = 'visible';
      if (started && !keep) {
        slow.push(dt);
        if (slow.length > 120) slow.shift();
        if (shouldDropToLite(slow)) return teardown();
      }
      started = true;
      const p1 = prog(s1);
      const t12 = enter(s2);
      const p2 = prog(s2);
      const t23 = enter(s3);
      const p3 = prog(s3);

      // S1 → S2: the hook follows scroll, cable length = lerp(short, long, p)
      const q = clamp01(p1 * 0.6 + t12 * 0.4);
      crane.setHookDrop(cableLength(q, dropShort, dropLong));
      crane.swing.rotation.z = swing(now / 1000);

      // the truck: comes in during the S1→S2 handover, drives through S2, stops for S3
      const tx = lerp(-46, -12, ease(t12)) + p2 * 26 + t23 * 4;
      const travel = tx + 46;
      truck.group.position.x = tx;
      const turn = travel / truck.wheelR; // wheels: rotation = distance / radius
      for (const wh of truck.wheels) wh.rotation.z = -turn;
      const deg = doorDeg(p3);
      for (const d of truck.doors) d.hinge.rotation.y = d.side * THREE.MathUtils.degToRad(deg);

      // camera: hero → road → behind the truck
      const fitHero = Math.max(
        64,
        49 / 0.86 / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect,
      );
      const heroP = tmpP.set(0, WORD_Y + 0.5, fitHero);
      const heroT = tmpT.set(0, WORD_Y + 0.5, 0);
      const fitRoad = Math.max(1, 1.25 / camera.aspect);
      const roadX = tx * 0.55 + 1;
      const roadP = new THREE.Vector3(roadX + 2, 3.4, LANE_Z + 26 * fitRoad);
      const roadT = new THREE.Vector3(roadX, 2.3, LANE_Z);
      const e12 = ease(t12);
      camPos.lerpVectors(heroP, roadP, e12);
      camTgt.lerpVectors(heroT, roadT, e12);
      let offset = 0.2 * e12; // truck in the top half while the page runs below it
      let dark = 0;
      if (t23 > 0) {
        const c = portalCamera(p3);
        const a = THREE.MathUtils.degToRad(c.angleDeg);
        const rear = new THREE.Vector3(tx + truck.rearX, truck.doorY, LANE_Z);
        const dist = (c.dist / 1500) * 24 * fitRoad;
        const pp = new THREE.Vector3(
          rear.x - Math.sin(a) * dist,
          truck.doorY + 0.6 * (1 - c.dark),
          LANE_Z + Math.cos(a) * dist,
        );
        const pt = new THREE.Vector3(rear.x + 6 * c.dark + 2 * (1 - span(p3, 0, 0.3)), truck.doorY, LANE_Z);
        const e = ease(t23);
        camPos.lerp(pp, e);
        camTgt.lerp(pt, e);
        offset *= 1 - e;
        dark = c.dark;
      }
      camera.position.copy(camPos);
      camera.lookAt(camTgt);
      camera.setViewOffset(w, h, 0, offset * h, w, h);
      if (blackout) blackout.style.opacity = String(dark);

      sun.position.set(camTgt.x + 30, 60, 45);
      sun.target.position.set(camTgt.x, 0, 0);
      renderer.render(scene, camera);
      if (!intro.dataset.ready) intro.dataset.ready = '1';
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  function teardown() {
    cancelAnimationFrame(raf);
    io.disconnect();
    window.removeEventListener('resize', size);
    renderer.dispose();
    canvas.remove();
    delete intro.dataset.webgl;
    delete intro.dataset.ready;
    document.documentElement.dataset.tier = 'lite';
  }
  return true;
}
