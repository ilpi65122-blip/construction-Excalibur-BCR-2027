/**
 * S5 floor picker and the floor explorer (WEB-0022). Every floor opens its own room in a full-screen
 * dialog: the bare shell first, then the finished room wipes over it; drag to compare, ride up or down.
 * Works in every tier (static: no wipe animation). Without JavaScript the floor links jump to #inside.
 */
type Tier = 'full' | 'lite' | 'static';

export function initFloors(tier: Tier): void {
  const strips = [...document.querySelectorAll<HTMLAnchorElement>('[data-floor]')];
  const name = document.querySelector<HTMLElement>('[data-floor-name]');
  const roomName = document.querySelector<HTMLElement>('[data-floor-room]');
  const enter = document.querySelector<HTMLAnchorElement>('[data-floor-enter]');
  const stage = document.querySelector<HTMLElement>('[data-zoom]');
  const dialog = document.querySelector<HTMLDialogElement>('[data-rooms]');
  let level = '07';

  const stripOf = (n: string) => strips.find((a) => a.dataset.level === n);
  const pick = (a: HTMLAnchorElement) => {
    level = a.dataset.level ?? level;
    if (name) name.textContent = a.dataset.floor ?? '';
    if (roomName) roomName.textContent = a.dataset.roomName ?? '';
    if (enter?.dataset.template) enter.firstChild!.textContent = enter.dataset.template.replace('{n}', level);
    strips.forEach((s) => s.classList.toggle('on', s === a));
  };
  strips.forEach((a) => {
    a.addEventListener('mouseenter', () => pick(a));
    a.addEventListener('focus', () => pick(a));
  });
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const views = [...dialog.querySelectorAll<HTMLElement>('[data-room-view]')];
  const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('[data-rooms-go]')];
  const range = dialog.querySelector<HTMLInputElement>('[data-room-range]')!;
  const label = dialog.querySelector<HTMLElement>('[data-rooms-level]')!;
  const up = dialog.querySelector<HTMLButtonElement>('[data-rooms-up]')!;
  const down = dialog.querySelector<HTMLButtonElement>('[data-rooms-down]')!;
  let raf = 0;

  const split = (v: number) => {
    dialog.style.setProperty('--split', `${v}%`);
    range.value = String(v);
  };
  /** The finished room wipes in over the bare one, then settles so both can be seen. */
  const wipe = () => {
    cancelAnimationFrame(raf);
    if (tier === 'static') return split(60);
    const t0 = performance.now();
    split(0);
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0 - 500) / 1900));
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      split(Math.round(e * 640) / 10);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const show = (n: string) => {
    const strip = stripOf(n);
    if (!strip) return;
    const before = views.find((v) => v.classList.contains('on'))?.dataset.roomView;
    const goingUp = Number(n) >= Number(level);
    pick(strip);
    label.textContent = (label.dataset.template ?? '{n}').replace('{n}', n);
    buttons.forEach((b) => b.setAttribute('aria-current', String(b.dataset.roomsGo === n)));
    up.disabled = !stripOf(String(Number(n) + 1).padStart(2, '0'));
    down.disabled = !stripOf(String(Number(n) - 1).padStart(2, '0'));
    dialog.style.setProperty('--ride', goingUp ? '-1' : '1');
    views.forEach((v) => {
      const on = v.dataset.roomView === strip.dataset.room;
      v.classList.toggle('on', on);
      if (on)
        v.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((im) => {
          if (!im.src) im.src = im.dataset.src!;
        });
    });
    if (before !== strip.dataset.room) wipe();
  };
  const open = (n: string) => {
    views.forEach((v) => v.classList.remove('on'));
    show(n);
    dialog.showModal();
    document.documentElement.classList.add('rooms-open');
  };
  const go = (e: Event, a?: HTMLAnchorElement) => {
    e.preventDefault();
    if (a) pick(a);
    const strip = a ?? stripOf(level);
    if (tier === 'static' || !stage || !strip) return open(level);
    // fly towards the chosen floor, then step inside
    const r = strip.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    stage.style.transformOrigin = `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px`;
    stage.classList.add('zoom');
    setTimeout(() => {
      open(level);
      stage.classList.remove('zoom');
    }, 700);
  };
  strips.forEach((a) => a.addEventListener('click', (e) => go(e, a)));
  enter?.addEventListener('click', (e) => go(e));

  const step = (d: number) => show(String(Number(level) + d).padStart(2, '0'));
  up.addEventListener('click', () => step(1));
  down.addEventListener('click', () => step(-1));
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.roomsGo!)));
  range.addEventListener('input', () => {
    cancelAnimationFrame(raf);
    dialog.style.setProperty('--split', `${range.value}%`);
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      step(e.key === 'ArrowUp' ? 1 : -1);
    }
  });
  dialog.querySelector('[data-rooms-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(raf);
    document.documentElement.classList.remove('rooms-open');
    stripOf(level)?.focus({ preventScroll: true });
  });
}
