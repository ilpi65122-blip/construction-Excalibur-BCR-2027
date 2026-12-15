/**
 * WEB-0022 hero: the crane lowers the gold I into the name, gold dust drifts through the light,
 * the layers lean with the pointer, and scrolling finishes the tower floor by floor.
 * Moving tiers only; the static tier shows the finished scene.
 */
import { lerp, span, swing } from '../lib/story';

type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;
const FLOORS = 15;
/** Where the building itself starts and ends inside the tower image (the crane stands above it). */
const ROOF = 0.8;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

interface Mote {
  x: number;
  y: number;
  z: number;
  r: number;
  s: number;
  a: number;
}

export function initHero(ScrollTrigger: ST, pin: boolean, full: boolean): void {
  const sec = document.querySelector<HTMLElement>('[data-story="lift"]');
  const stage = sec?.querySelector<HTMLElement>('[data-hero]');
  if (!sec || !stage) return;
  const hang = stage.querySelector<SVGGElement>('[data-hang]')!;
  const tower = stage.querySelector<HTMLElement>('[data-tower]')!;
  const scan = stage.querySelector<HTMLElement>('[data-scan]')!;
  const word = stage.querySelector<HTMLElement>('.word svg') as unknown as SVGElement;
  const lead = stage.querySelector<HTMLElement>('.lead img')!;
  const copy = stage.querySelector<HTMLElement>('.copy')!;
  const sky = stage.querySelector<HTMLElement>('.sky img')!;
  let p = 0;
  let build = 0;

  const apply = (v: number) => {
    p = v;
    sec.dataset.progress = String(p);
    build = span(p, 0.04, 0.8);
    stage.style.setProperty('--build', build.toFixed(4));
    stage.style.setProperty('--scan', build > 0.01 && build < 0.99 ? '1' : '0');
    const level = Math.min(FLOORS, Math.max(1, Math.ceil((build / ROOF) * FLOORS)));
    scan.dataset.now = (scan.dataset.label ?? '').replace('{n}', String(level).padStart(2, '0'));
    // the camera pushes in: near layers move more than far ones
    tower.style.transform = `scale(${lerp(1, 1.1, p).toFixed(4)})`;
    sky.style.transform = `scale(${lerp(1, 1.1, p).toFixed(4)}) translateY(${(p * 2).toFixed(2)}%)`;
    word.style.transform = `translateY(${(-p * 12).toFixed(2)}%)`;
    lead.style.transform = `scale(${lerp(1, 1.16, p).toFixed(4)}) translateY(${(p * 22).toFixed(2)}%)`;
    copy.style.opacity = String(1 - span(p, 0.86, 1));
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=190%' : 'bottom top',
    pin: pin ? stage : false,
    pinSpacing: true,
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });

  // pointer parallax: every layer leans by its own depth
  let tx = 0;
  let ty = 0;
  let cx = 0;
  let cy = 0;
  stage.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
    el.style.setProperty('--d', String(-Number(el.dataset.depth)));
  });
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    stage.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    });
  }

  const canvas = stage.querySelector<HTMLCanvasElement>('[data-dust]')!;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  const size = () => {
    const dpr = Math.min(1.5, window.devicePixelRatio);
    w = stage.clientWidth;
    h = stage.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  window.addEventListener('resize', size);
  const motes: Mote[] = Array.from({ length: full ? 110 : 45 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.3 + Math.random() * 0.7,
    r: 0.5 + Math.random() * 1.7,
    s: Math.random() * 6.28,
    a: 0.2 + Math.random() * 0.6,
  }));
  /** Sparks fall from the line where the floors are being finished. */
  const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  let lastBuild = 0;

  const t0 = performance.now();
  let last = t0;
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(sec);

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    if (!visible || document.hidden) return;
    const sec0 = (now - t0) / 1000;
    // the crane lowers the I into the word, then it keeps swinging a little
    const drop = ease(span(sec0, 0.3, 2.3));
    const sway = swing(sec0) * lerp(1.6, 0.18, drop);
    hang.setAttribute(
      'transform',
      `translate(0 ${((drop - 1) * 420).toFixed(2)}) rotate(${((sway * 180) / Math.PI).toFixed(3)} 528.7 -700)`,
    );
    cx += (tx - cx) * Math.min(1, dt * 4);
    cy += (ty - cy) * Math.min(1, dt * 4);
    stage.style.setProperty('--px', cx.toFixed(4));
    stage.style.setProperty('--py', cy.toFixed(4));
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= dt * 0.016 * m.z;
      m.x += dt * 0.012 * m.z + Math.sin(sec0 * 0.5 + m.s) * 0.00016;
      if (m.y < -0.02) m.y = 1.02;
      if (m.x > 1.02) m.x = -0.02;
      const tw = 0.55 + 0.45 * Math.sin(sec0 * 1.6 + m.s);
      ctx.globalAlpha = m.a * tw;
      ctx.fillStyle = '#ffce7a';
      ctx.beginPath();
      ctx.arc(m.x * w - cx * 30 * m.z, m.y * h - cy * 16 * m.z - p * 160 * m.z, m.r * m.z * 1.5, 0, 6.283);
      ctx.fill();
    }
    if (full && build > 0.01 && build < 0.99 && Math.abs(build - lastBuild) > 0.0004) {
      const r = scan.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      for (let i = 0; i < 5 && sparks.length < 160; i++)
        sparks.push({
          x: r.left - s.left + r.width * (0.1 + Math.random() * 0.8),
          y: r.top - s.top,
          vx: (Math.random() - 0.5) * 120,
          vy: -60 + Math.random() * 70,
          life: 0.5 + Math.random() * 0.7,
        });
    }
    lastBuild = build;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffe1a0';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const k = sparks[i];
      k.life -= dt;
      if (k.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      k.vy += 420 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      ctx.globalAlpha = Math.min(1, k.life * 2);
      ctx.beginPath();
      ctx.moveTo(k.x, k.y);
      ctx.lineTo(k.x - k.vx * 0.04, k.y - k.vy * 0.04);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  requestAnimationFrame(frame);
}
