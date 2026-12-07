/**
 * R-M1 "at most one WebGL canvas on screen at a time": every 3D scene registers the sections it draws in;
 * only the most visible registered section may render, every other scene hides its canvas and shows its
 * SVG version until it is the most visible again.
 */
type Listener = (active: boolean) => void;
const entries = new Map<Element, { ratio: number; listener: Listener }>();
let current: Element | null = null;

const observer =
  typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver(
        (changes) => {
          for (const c of changes) {
            const e = entries.get(c.target);
            // Share of the viewport the section covers (a tall pinned section has a small intersectionRatio).
            const vh = c.rootBounds?.height || window.innerHeight;
            if (e) e.ratio = c.isIntersecting ? c.intersectionRect.height / vh : 0;
          }
          pick();
        },
        { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
      );

function pick() {
  let best: Element | null = null;
  let bestRatio = 0;
  for (const [el, e] of entries) {
    if (e.ratio > bestRatio) {
      best = el;
      bestRatio = e.ratio;
    }
  }
  if (best === current) return;
  const prev = current;
  current = best;
  if (prev) entries.get(prev)?.listener(false);
  if (best) entries.get(best)?.listener(true);
}

/** Register a section; the listener hears when it gains or loses the one WebGL slot. Returns an unregister. */
export function claimSlot(section: Element, listener: Listener): () => void {
  entries.set(section, { ratio: 0, listener });
  observer?.observe(section);
  return () => {
    observer?.unobserve(section);
    entries.delete(section);
    if (current === section) {
      current = null;
      pick();
    }
  };
}
