import { bandX, dayAt, doorDeg, frameOpacity, liftState, portalCamera, swing, wheelDeg } from '../lib/story';

type Tier = 'full' | 'lite' | 'static';

/** Home page scroll story. Static tier: nothing runs, every section shows its final state (R-T1, R-T2). */
export async function initHome(): Promise<void> {
  const tier = (document.documentElement.dataset.tier ?? 'static') as Tier;
  initBeforeAfter(); // the drag slider works in lite and full
  initFloors();
  if (tier === 'static') return;

  const { gsap } = await import('gsap');
  const { ScrollTrigger } = await import('gsap/ScrollTrigger');
  gsap.registerPlugin(ScrollTrigger);
  // Edge case: a landscape phone has too little height for pinning, so sections just scroll.
  const pinOk = !window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
  lift(ScrollTrigger, pinOk, tier);
  services(ScrollTrigger, pinOk);
  portal(ScrollTrigger, pinOk);
  build(ScrollTrigger, pinOk);
  counter(ScrollTrigger);
  model(gsap);

  if (tier === 'full') {
    // WEB-0008: the 3D crane and van load after first paint, only in the full tier (R-P1).
    const el = document.querySelector<HTMLElement>('[data-story="lift"]');
    const s2 = document.querySelector<HTMLElement>('[data-story="services"]');
    const s3 = document.querySelector<HTMLElement>('[data-story="portal"]');
    const idle = (fn: () => void) =>
      'requestIdleCallback' in window ? window.requestIdleCallback(fn) : setTimeout(fn, 200);
    if (el) idle(() => void import('./scene3d').then((m) => m.mount3d(el)).catch(() => {}));
    // WEB-0010: the 3D van (S2) and the door fly-through (S3), one canvas between them.
    if (s2 && s3) idle(() => void import('./van3d').then((m) => m.mountVan(s2, s3)).catch(() => {}));
  }
}

type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;

function lift(ScrollTrigger: ST, pin: boolean, tier: Tier) {
  const sec = document.querySelector<HTMLElement>('[data-story="lift"]');
  if (!sec) return;
  const LIFT = Number(sec.dataset.lift);
  const hook = sec.querySelector<SVGGElement>('.hook')!;
  const iObj = sec.querySelector<SVGGElement>('.i-object')!;
  const cable = sec.querySelector<SVGLineElement>('.cable')!;
  const swingG = sec.querySelector<SVGGElement>('.swing')!;
  const y2 = Number(cable.dataset.y2);
  const px = swingG.dataset.pivotX;
  const py = swingG.dataset.pivotY;
  const apply = (p: number) => {
    const s = liftState(p, LIFT);
    iObj.setAttribute('transform', `translate(0 ${-s.iLift})`);
    hook.setAttribute('transform', `translate(0 ${s.hookOffset})`);
    cable.setAttribute('y2', String(y2 + s.hookOffset));
    sec.dataset.progress = String(p);
    sec.dispatchEvent(new CustomEvent('story:progress', { detail: p }));
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=200%' : 'bottom top',
    pin: pin ? sec.querySelector('.stage') : false,
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
  let raf = 0;
  const tick = (ms: number) => {
    if (!document.hidden)
      swingG.setAttribute('transform', `rotate(${(swing(ms / 1000) * 180) / Math.PI} ${px} ${py})`);
    raf = requestAnimationFrame(tick);
  };
  if (tier !== 'static') raf = requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(tick);
  });
}

function services(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="services"]');
  if (!sec) return;
  const band = sec.querySelector<HTMLElement>('.band')!;
  const van = sec.querySelector<SVGSVGElement>('.van')!;
  const wheels = [...sec.querySelectorAll<SVGGElement>('.wheel')];
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=200%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => {
      sec.dataset.progress = String(st.progress);
      sec.dispatchEvent(new CustomEvent('story:progress', { detail: st.progress }));
      const x = bandX(st.progress, band.scrollWidth, window.innerWidth);
      band.style.transform = `translateX(${x}px)`;
      const drive = st.progress * window.innerWidth * 0.5;
      van.style.transform = `translateX(${drive - window.innerWidth * 0.12}px)`;
      const deg = wheelDeg(drive, 52 * (van.getBoundingClientRect().width / 900));
      wheels.forEach((w) => w.style.setProperty('transform', `rotate(${deg}deg)`));
    },
  });
}

function portal(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="portal"]');
  if (!sec) return;
  const [l, r] = sec.querySelectorAll<HTMLElement>('.door');
  const text = sec.querySelector<HTMLElement>('.s3-text')!;
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=120%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => {
      sec.dataset.progress = String(st.progress);
      sec.dispatchEvent(new CustomEvent('story:progress', { detail: st.progress }));
      const d = doorDeg(st.progress);
      l.style.transform = `perspective(900px) rotateY(${-d}deg)`;
      r.style.transform = `perspective(900px) rotateY(${d}deg)`;
      // With the 3D van (WEB-0010) the text comes up as the screen goes dark; 2D: after the doors open.
      const fade =
        sec.dataset.webgl === 'on' ? portalCamera(st.progress).dark : Math.max(0, (st.progress - 0.5) / 0.3);
      l.style.opacity = r.style.opacity = String(1 - Math.min(1, fade));
      text.style.opacity = String(Math.min(1, fade));
    },
  });
  text.style.opacity = '0';
}

function build(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="build"]');
  if (!sec) return;
  const frames = [...sec.querySelectorAll<HTMLElement>('.frame')];
  const steps = [...sec.querySelectorAll<HTMLElement>('.steps li')];
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top+=68',
    end: pin ? '+=200%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => {
      frames.forEach((f, i) => (f.style.opacity = String(frameOpacity(st.progress, i, frames.length))));
      const now = Math.round(st.progress * (frames.length - 1));
      steps.forEach((li, i) => li.classList.toggle('on', i === now));
    },
  });
}

function counter(ScrollTrigger: ST) {
  const sec = document.querySelector<HTMLElement>('[data-story="numbers"]');
  if (!sec) return;
  const days = Number(sec.dataset.days);
  const num = sec.querySelector<HTMLElement>('[data-counter]')!;
  const phases = [...sec.querySelectorAll<HTMLElement>('.phases li')];
  const apply = (p: number) => {
    const day = dayAt(p, days);
    num.textContent = String(day);
    phases.forEach((li) => li.classList.toggle('done', day >= Number(li.dataset.day)));
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top 70%',
    end: 'bottom 40%',
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
}

function model(gsap: typeof import('gsap').gsap) {
  const items = document.querySelectorAll('[data-story="model"] .chain li');
  gsap.from(items, {
    opacity: 0,
    y: 30,
    stagger: 0.2,
    scrollTrigger: { trigger: '[data-story="model"]', start: 'top 70%' },
  });
}

function initFloors() {
  const name = document.querySelector<HTMLElement>('[data-floor-name]');
  document.querySelectorAll<HTMLAnchorElement>('[data-floor]').forEach((a) => {
    const show = () => name && (name.textContent = a.dataset.floor ?? '');
    a.addEventListener('mouseenter', show);
    a.addEventListener('focus', show);
  });
}

function initBeforeAfter() {
  const range = document.querySelector<HTMLInputElement>('[data-ba-range]');
  const box = range?.closest<HTMLElement>('.ba');
  if (!range || !box) return;
  range.addEventListener('input', () => box.style.setProperty('--split', `${range.value}%`));
}
