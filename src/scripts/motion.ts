/**
 * WEB-0020 site-wide motion, on every page: scroll reveals, line drawings that draw themselves,
 * a scroll progress bar, magnetic buttons, card spotlights and scroll-highlighted statements.
 * Static tier (reduced motion, forced off): nothing moves and every element shows its final state.
 * Text is never changed, only opacity and transforms, so every tier reads the same (R-T2).
 */
export function initMotion(): void {
  const root = document.documentElement;
  const tier = root.dataset.tier ?? 'static';
  if (tier === 'static') return;
  root.classList.add('motion');
  reveals();
  progressBar();
  highlight();
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    magnetic();
    spotlight();
  }
}

/** [data-reveal] fades and slides in once; [data-stagger] children follow one another; svg[data-draw] draws its lines. */
function reveals() {
  for (const g of document.querySelectorAll<HTMLElement>('[data-stagger]')) {
    [...g.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
  }
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-draw]')) {
    svg.querySelectorAll('path, line, rect, circle, polyline, polygon, ellipse').forEach((el, i) => {
      if (el.hasAttribute('stroke-dasharray')) return; // dashed lines keep their dashes
      el.setAttribute('pathLength', '1');
      (el as SVGElement).style.setProperty('--d', String(i));
    });
    svg.classList.add('armed');
  }
  const els = document.querySelectorAll<Element>('[data-reveal], [data-stagger], svg[data-draw]');
  if (!('IntersectionObserver' in window)) {
    els.forEach((e) => e.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  els.forEach((e) => io.observe(e));
}

/** A thin gold line at the top that fills as the page scrolls. */
function progressBar() {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  let queued = false;
  const draw = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  draw();
}

/** [data-highlight]: its words (spans) light up one by one while the block crosses the screen. */
function highlight() {
  const blocks = [...document.querySelectorAll<HTMLElement>('[data-highlight]')];
  if (!blocks.length) return;
  const words = blocks.map((b) => [...b.querySelectorAll<HTMLElement>('.w')]);
  let queued = false;
  const draw = () => {
    queued = false;
    const vh = window.innerHeight;
    blocks.forEach((b, bi) => {
      const r = b.getBoundingClientRect();
      // 0 when the block's top is at 85% of the screen, 1 when its bottom reaches 45%
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      const lit = Math.round(p * words[bi].length);
      words[bi].forEach((w, i) => w.classList.toggle('lit', i < lit));
    });
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  };
  for (const b of blocks) b.classList.add('hl-on');
  window.addEventListener('scroll', onScroll, { passive: true });
  draw();
}

/** Pill buttons lean towards the pointer. */
function magnetic() {
  for (const el of document.querySelectorAll<HTMLElement>('.pill, [data-magnetic]')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22;
      const y = (e.clientY - r.top - r.height / 2) * 0.32;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  }
}

/** [data-spot] cards: a soft light follows the pointer, and the card tilts a little. */
function spotlight() {
  for (const el of document.querySelectorAll<HTMLElement>('[data-spot]')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      if (el.hasAttribute('data-tilt')) {
        el.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`);
        el.style.setProperty('--ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
      }
    });
    el.addEventListener('pointerleave', () => {
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    });
  }
}
