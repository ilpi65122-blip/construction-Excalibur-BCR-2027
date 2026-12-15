import {
  bandX,
  cableLength,
  dayAt,
  dayLabel,
  doorDeg,
  frameOpacity,
  portalCamera,
  span,
  swing,
  wheelDeg,
} from '../lib/story';

type Tier = 'full' | 'lite' | 'static';
type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;

/** Home page scroll story (WEB-0019). Static tier: nothing runs, every section shows its final state (R-T1, R-T2). */
export async function initHome(): Promise<void> {
  const tier = (document.documentElement.dataset.tier ?? 'static') as Tier;
  initBeforeAfter(); // the drag slider works in every tier
  initFloors(tier);
  if (tier === 'static') return loaderDone();

  const { gsap } = await import('gsap');
  const { ScrollTrigger } = await import('gsap/ScrollTrigger');
  gsap.registerPlugin(ScrollTrigger);
  // Edge case: a landscape phone has too little height for pinning, so sections just scroll.
  const pinOk = !window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
  lift(ScrollTrigger, pinOk);
  road(ScrollTrigger, pinOk);
  portal(ScrollTrigger, pinOk);
  street(ScrollTrigger, pinOk);
  inside(ScrollTrigger, pinOk);
  model(gsap);
  panels(gsap, ScrollTrigger);

  if (tier === 'full') {
    // The 3D intro loads after first paint (R-P1); the loader counts while it does.
    const intro = document.querySelector<HTMLElement>('[data-story="intro"]');
    const s1 = document.querySelector<HTMLElement>('[data-story="lift"]');
    const s2 = document.querySelector<HTMLElement>('[data-story="services"]');
    const s3 = document.querySelector<HTMLElement>('[data-story="portal"]');
    if (intro && s1 && s2 && s3) {
      const counting = countLoader();
      import('./intro3d')
        .then((m) => m.mountIntro(intro, s1, s2, s3))
        .catch(() => false)
        .finally(() => counting.finish());
      return;
    }
  }
  loaderDone();
}

/* ---------- loader ---------- */

function loaderDone() {
  const l = document.querySelector<HTMLElement>('[data-loader]');
  if (!l) return;
  l.classList.add('done');
  setTimeout(() => l.remove(), 700);
}

/** Counts 0 → 90 while the 3D scene loads, then runs to 100 and lifts (never longer than 6 s). */
function countLoader() {
  const num = document.querySelector<HTMLElement>('[data-loader-num]');
  let shown = 0;
  let target = 90;
  let done = false;
  const tick = () => {
    shown += Math.max(1, (target - shown) * 0.08);
    if (shown > target) shown = target;
    if (num) num.textContent = String(Math.floor(shown));
    if (done && shown >= 100) return loaderDone();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const finish = () => {
    done = true;
    target = 100;
  };
  setTimeout(finish, 6000);
  return { finish };
}

/* ---------- S1 crane (SVG, lite) ---------- */

function lift(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="lift"]');
  if (!sec) return;
  const DROP = Number(sec.dataset.drop);
  const load = sec.querySelector<SVGGElement>('.load')!;
  const cable = sec.querySelector<SVGLineElement>('.cable')!;
  const swingG = sec.querySelector<SVGGElement>('.swing')!;
  const y2 = Number(cable.dataset.y2);
  const apply = (p: number) => {
    // the hook follows scroll: cable length = lerp(short, long, p)
    const d = cableLength(p, 0, DROP);
    load.setAttribute('transform', `translate(0 ${d})`);
    cable.setAttribute('y2', String(y2 + d));
    sec.dataset.progress = String(p);
  };
  apply(0);
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=150%' : 'bottom top',
    pin: pin ? sec.querySelector('.stage') : false,
    pinSpacing: true,
    scrub: true,
    onUpdate: (st) => apply(st.progress),
  });
  const px = swingG.dataset.pivotX;
  const py = swingG.dataset.pivotY;
  const tick = (ms: number) => {
    if (!document.hidden)
      swingG.setAttribute('transform', `rotate(${(swing(ms / 1000) * 180) / Math.PI} ${px} ${py})`);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- S2 the road ---------- */

function road(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="services"]');
  if (!sec) return;
  const track = sec.querySelector<HTMLElement>('.track')!;
  const truck = sec.querySelector<SVGSVGElement>('.truck')!;
  const wheels = [...sec.querySelectorAll<SVGGElement>('.wheel')];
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
      // lite truck: drives across; wheels turn by distance ÷ radius
      const drive = p * window.innerWidth * 0.5;
      truck.style.transform = `translateX(${drive - window.innerWidth * 0.12}px)`;
      const scale = truck.getBoundingClientRect().width / 1000;
      const deg = wheelDeg(drive, 26 * scale);
      wheels.forEach((w) => (w.style.transform = `rotate(${deg}deg)`));
      const on = span(p, 0.62, 0.8);
      rolls.forEach((r) => (r.textContent = String(Math.round(Number(r.dataset.roll) * on))));
    },
  });
}

/* ---------- S3 into the truck ---------- */

function portal(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="portal"]');
  if (!sec) return;
  const [l, r] = sec.querySelectorAll<HTMLElement>('.door');
  const text = sec.querySelector<HTMLElement>('.s3-text')!;
  const intro = sec.closest<HTMLElement>('.intro');
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=150%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => {
      const p = st.progress;
      sec.dataset.progress = String(p);
      const d = doorDeg(p);
      l.style.transform = `perspective(900px) rotateY(${-d}deg)`;
      r.style.transform = `perspective(900px) rotateY(${d}deg)`;
      // 3D: the text comes up as the screen goes dark inside the box; 2D: after the doors open.
      const fade = intro?.dataset.ready ? portalCamera(p).dark : Math.max(0, (p - 0.5) / 0.3);
      l.style.opacity = r.style.opacity = String(1 - Math.min(1, fade));
      text.style.opacity = String(Math.min(1, fade));
    },
  });
  text.style.opacity = '0';
}

/* ---------- S4 street time-lapse + day counter ---------- */

function street(ScrollTrigger: ST, pin: boolean) {
  const sec = document.querySelector<HTMLElement>('[data-story="build"]');
  if (!sec) return;
  const stage = sec.querySelector<HTMLElement>('.s4-stage')!;
  const box = sec.querySelector<HTMLElement>('[data-frames]')!;
  const frames = [...sec.querySelectorAll<HTMLElement>('.frame')];
  const days = Number(sec.dataset.days);
  const num = sec.querySelector<HTMLElement>('[data-counter]')!;
  const phases = [...sec.querySelectorAll<HTMLElement>('.phases li')];
  const apply = (p: number) => {
    // a thin slit of light opens onto the street (we are leaving the dark box)
    const slit = span(p, 0, 0.12);
    const side = (1 - slit) * 49.7;
    box.style.clipPath = `inset(${(1 - slit) * 12}% ${side}% ${(1 - slit) * 12}% ${side}%)`;
    const q = span(p, 0.12, 0.95);
    frames.forEach((f, i) => (f.style.opacity = String(frameOpacity(q, i, frames.length))));
    // day = round(1 + p·639): 001 → 640; the 4 phases tick at fixed days
    const day = dayAt(q, days);
    num.textContent = dayLabel(day);
    phases.forEach((li) => li.classList.toggle('done', day >= Number(li.dataset.day)));
    stage.style.setProperty('--copy', String(span(p, 0.1, 0.2)));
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
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: pin ? '+=250%' : 'bottom top',
    pin,
    scrub: true,
    onUpdate: (st) => {
      frames.forEach((f, i) => (f.style.opacity = String(frameOpacity(st.progress, i, frames.length))));
      const now = Math.round(st.progress * (frames.length - 1));
      steps.forEach((li, i) => li.classList.toggle('on', i === now));
    },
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
  gsap.from('[data-story="model"] .s8-truck', {
    xPercent: -60,
    opacity: 0,
    scrollTrigger: { trigger: '[data-story="model"]', start: 'top 80%', end: 'top 20%', scrub: true },
  });
}

/* ---------- S5 floor picker: hover glows "Level 07", click steps inside ---------- */

function initFloors(tier: Tier) {
  const name = document.querySelector<HTMLElement>('[data-floor-name]');
  const enter = document.querySelector<HTMLAnchorElement>('[data-floor-enter]');
  const kicker = document.querySelector<HTMLElement>('[data-inside-kicker]');
  const stage = document.querySelector<HTMLElement>('[data-zoom]');
  let level = '07';
  const pick = (a: HTMLAnchorElement) => {
    level = a.dataset.level ?? level;
    if (name) name.textContent = a.dataset.floor ?? '';
    if (enter?.dataset.template) enter.firstChild!.textContent = enter.dataset.template.replace('{n}', level);
    if (kicker?.dataset.template) kicker.textContent = kicker.dataset.template.replace('{n}', level);
  };
  const go = (e: Event, a?: HTMLAnchorElement) => {
    if (a) pick(a);
    if (tier === 'static' || !stage) return; // plain anchor jump
    e.preventDefault();
    const target = document.getElementById('inside');
    const strip =
      a?.parentElement ?? stage.querySelector<HTMLElement>(`[data-level="${level}"]`)?.parentElement;
    if (strip) {
      const r = strip.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      stage.style.transformOrigin = `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px`;
    }
    stage.classList.add('zoom');
    setTimeout(() => {
      target?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
      stage.classList.remove('zoom');
    }, 750);
  };
  document.querySelectorAll<HTMLAnchorElement>('[data-floor]').forEach((a) => {
    a.addEventListener('mouseenter', () => pick(a));
    a.addEventListener('focus', () => pick(a));
    a.addEventListener('click', (e) => go(e, a));
  });
  enter?.addEventListener('click', (e) => go(e));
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
