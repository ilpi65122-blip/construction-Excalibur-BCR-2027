import { initFloors } from './floors';
import { initHero } from './hero';
import { bandX, dayAt, dayLabel, doorDeg, frameOpacity, lerp, span, wheelDeg } from '../lib/story';

type Tier = 'full' | 'lite' | 'static';
type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;

/** Home page scroll story (WEB-0019). Static tier: nothing runs, every section shows its final state (R-T1, R-T2). */
export async function initHome(): Promise<void> {
  const tier = (document.documentElement.dataset.tier ?? 'static') as Tier;
  initBeforeAfter(); // the drag slider works in every tier
  initFloors(tier);
  if (tier === 'static') return;

  const { gsap } = await import('gsap');
  const { ScrollTrigger } = await import('gsap/ScrollTrigger');
  gsap.registerPlugin(ScrollTrigger);
  // Edge case: a landscape phone has too little height for pinning, so sections just scroll.
  const pinOk = !window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
  initHero(ScrollTrigger, pinOk, tier === 'full');
  road(ScrollTrigger, pinOk);
  portal(ScrollTrigger, pinOk);
  street(ScrollTrigger, pinOk);
  inside(ScrollTrigger, pinOk);
  finish(ScrollTrigger);
  parallax();
  model(gsap);
  panels(gsap, ScrollTrigger);
}

/* ---------- S2 the road ---------- */

function road(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="services"]');
  if (!sec) return;
  const track = sec.querySelector<HTMLElement>('.track')!;
  const truck = sec.querySelector<HTMLElement>('.truck')!;
  const bg = sec.querySelector<HTMLElement>('[data-road]')!;
  const wheels = [...sec.querySelectorAll<SVGImageElement>('.wheel')];
  const rolls = [...sec.querySelectorAll<HTMLElement>('[data-roll]')];
  rolls.forEach((r) => (r.textContent = '0'));
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: () => `+=${Math.max(window.innerHeight * 2, track.scrollWidth - window.innerWidth)}`,
    pin,
    scrub: true,
    invalidateOnRefresh: true,
    onUpdate: (st) => {
      const p = st.progress;
      sec.dataset.progress = String(p);
      // the page becomes the road: translateX = −p·(track width − 100vw)
      track.style.transform = `translateX(${bandX(p, track.scrollWidth, window.innerWidth)}px)`;
      // the truck drives across; its wheels turn by distance ÷ radius; the city slides past behind it
      const size = truck.offsetWidth;
      const drive = p * window.innerWidth * 0.42;
      truck.style.transform = `translateX(${(drive - window.innerWidth * 0.2).toFixed(1)}px)`;
      const ground = drive + p * window.innerWidth * 1.6; // the road passes under it too
      const deg = wheelDeg(ground, (106 * size) / 2632);
      wheels.forEach((w) => (w.style.transform = `rotate(${deg.toFixed(1)}deg)`));
      bg.style.transform = `translateX(${(-p * 42).toFixed(2)}%)`;
      const on = span(p, 0.62, 0.8);
      rolls.forEach((r) => (r.textContent = String(Math.round(Number(r.dataset.roll) * on))));
    },
  });
}

/* ---------- S3 out of the truck: the doors open onto the street, the camera drives out ---------- */

/** Where the door opening sits in trailer-inside.webp, as shares of the image. */
const OPENING = { w: 0.2, cy: 0.511 };

function portal(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="portal"]');
  if (!sec) return;
  const [l, r] = sec.querySelectorAll<HTMLElement>('.door');
  const text = sec.querySelector<HTMLElement>('.s3-text')!;
  const box = sec.querySelector<HTMLElement>('[data-box]')!;
  const view = sec.querySelector<HTMLElement>('.s3-street img')!;
  box.style.transformOrigin = `50% ${OPENING.cy * 100}%`;
  const apply = (p: number) => {
    const d = doorDeg(span(p, 0.1, 0.62));
    l.style.transform = `perspective(900px) rotateY(${d}deg)`;
    r.style.transform = `perspective(900px) rotateY(${-d}deg)`;
    const out = span(p, 0.4, 1);
    // the opening has to grow past the edges of the screen (a little extra hides the frame)
    const full = (Math.max(1, window.innerWidth / box.offsetWidth) / OPENING.w) * 1.25;
    const zoom = lerp(1, full, out * out * out);
    box.style.transform = `scale(${zoom.toFixed(4)})`;
    // the street stays a little larger than the opening until it fills the screen
    const open = Math.max(
      (box.offsetHeight * 0.366 * zoom) / window.innerHeight,
      (box.offsetWidth * OPENING.w * zoom) / window.innerWidth,
    );
    view.style.transform = `scale(${Math.min(1, Math.max(0.62, open * 1.25)).toFixed(4)})`;
    text.style.opacity = String(1 - span(p, 0.3, 0.5));
    text.style.transform = `scale(${lerp(1, 1.25, span(p, 0.2, 0.5)).toFixed(3)})`;
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=170%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
}

/* ---------- S4 street time-lapse + day counter ---------- */

function street(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="build"]');
  if (!sec) return;
  const stage = sec.querySelector<HTMLElement>('.s4-stage')!;
  const frames = [...sec.querySelectorAll<HTMLElement>('.frame')];
  const days = Number(sec.dataset.days);
  const num = sec.querySelector<HTMLElement>('[data-counter]')!;
  const phases = [...sec.querySelectorAll<HTMLElement>('.phases li')];
  const apply = (p: number) => {
    // S3 drove out of the truck into this same street, so the time-lapse starts right away
    const q = span(p, 0.04, 0.95);
    frames.forEach((f, i) => (f.style.opacity = String(frameOpacity(q, i, frames.length))));
    // day = round(1 + p·639): 001 → 640; the 4 phases tick at fixed days
    const day = dayAt(q, days);
    num.textContent = dayLabel(day);
    phases.forEach((li) => li.classList.toggle('done', day >= Number(li.dataset.day)));
    stage.style.setProperty('--copy', String(span(p, 0, 0.06)));
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=320%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
}

/* ---------- S6 inside the floor ---------- */

function inside(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="inside"]');
  if (!sec) return;
  const frames = [...sec.querySelectorAll<HTMLElement>('.frame')];
  const steps = [...sec.querySelectorAll<HTMLElement>('.steps li')];
  const show = (p: number) => {
    frames.forEach((f, i) => (f.style.opacity = String(frameOpacity(p, i, frames.length))));
    const now = Math.round(p * (frames.length - 1));
    steps.forEach((li, i) => li.classList.toggle('on', i === now));
  };
  show(0); // before the first scroll event the last frame (the finished room) would lie on top
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=250%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => show(st.progress),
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

/* ---------- S7: the finished room wipes in behind a gold blade ---------- */

function finish(ScrollTrigger: ST) {
  const photo = document.querySelector<HTMLElement>('[data-wipe]');
  if (!photo) return;
  const apply = (p: number) => photo.style.setProperty('--wipe', p.toFixed(4));
  apply(0);
  ScrollTrigger.create({
    trigger: photo,
    start: 'top 75%',
    end: 'top 5%',
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
}

/** [data-parallax] photo backgrounds move slower than the page. */
function parallax() {
  const list = [...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const draw = () => {
    const vh = window.innerHeight;
    for (const el of list) {
      const r = el.parentElement!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const q = (r.top + r.height / 2 - vh / 2) / (vh + r.height); // −0.5 … 0.5
      (el.firstElementChild as HTMLElement).style.transform =
        `translateY(${(-q * 16).toFixed(2)}%) scale(1.16)`;
    }
  };
  let queued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        draw();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', draw);
  draw();
}

function initBeforeAfter() {
  const range = document.querySelector<HTMLInputElement>('[data-ba-range]');
  const box = range?.closest<HTMLElement>('.ba');
  if (!range || !box) return;
  range.addEventListener('input', () => box.style.setProperty('--split', `${range.value}%`));
}

/* ---------- S10 trades (WEB-0020): titles fill as they arrive; on wide screens each chapter sinks under the next ---------- */

function panels(gsap: typeof import('gsap').gsap, ScrollTrigger: ST) {
  const list = [...document.querySelectorAll<HTMLElement>('[data-panel]')];
  list.forEach((panel) => {
    const title = panel.querySelector<HTMLElement>('[data-fill]');
    if (!title) return;
    title.style.setProperty('--fill', '0%');
    ScrollTrigger.create({
      trigger: panel,
      start: 'top 80%',
      end: 'top 15%',
      scrub: true,
      onUpdate: (st) => title.style.setProperty('--fill', `${(st.progress * 100).toFixed(1)}%`),
    });
  });
  // Same condition as the sticky rule in home.css.
  if (!window.matchMedia('(min-width: 901px) and (min-height: 680px)').matches) return;
  list.forEach((panel, i) => {
    const next = list[i + 1];
    if (!next) return;
    gsap.to(panel, {
      scale: 0.92,
      '--dim': 0.55,
      ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true },
    });
  });
}
