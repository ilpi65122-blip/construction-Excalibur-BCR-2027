/**
 * WEB-0020 inner-page interactions that work in every tier (they follow the visitor, they do not play by themselves).
 * Projects: the street scrubber — move across the image (or use the slider) to see the job grow.
 */
export function initPages(): void {
  for (const box of document.querySelectorAll<HTMLElement>('[data-scrub]')) scrubber(box);
}

function scrubber(box: HTMLElement) {
  const imgs = [...box.querySelectorAll<HTMLImageElement>('img')];
  const ticks = [...box.querySelectorAll<HTMLElement>('.scrub-ticks li')];
  const range = box.querySelector<HTMLInputElement>('[data-scrub-range]');
  const show = (n: number) => {
    const k = Math.min(imgs.length, Math.max(1, n)) - 1;
    imgs.forEach((im, i) => im.classList.toggle('on', i === k));
    ticks.forEach((t, i) => t.classList.toggle('on', i <= k));
    if (range && range.value !== String(k + 1)) range.value = String(k + 1);
  };
  box.addEventListener('pointermove', (e) => {
    const r = box.getBoundingClientRect();
    show(Math.floor(((e.clientX - r.left) / r.width) * imgs.length) + 1);
  });
  range?.addEventListener('input', () => show(Number(range.value)));
}
