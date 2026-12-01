// Pointer and scroll effects, applied with data attributes so components stay plain:
//   data-tilt      card tilts toward the cursor and gets a light spot
//   data-magnetic  element is gently pulled toward the cursor
//   data-spot      surface shows a soft light that follows the cursor
// Scroll state: <html data-scrolled> once the page moves, and --progress (0 to 1) for progress indicators.
// Pointer effects only run for fine pointers (mouse, pen) and when motion is allowed.

const fine = () => window.matchMedia('(pointer: fine)').matches;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const enabled = () => fine() && !reduced();

const setVars = (el: HTMLElement, vars: Record<string, string>) => {
  for (const key of Object.keys(vars)) el.style.setProperty(key, vars[key]);
};

let activeTilt: HTMLElement | null = null;
let activeMagnet: HTMLElement | null = null;

document.addEventListener('pointermove', (event) => {
  if (!enabled()) return;
  const target = event.target as Element | null;

  const tilt = target?.closest?.('[data-tilt]') as HTMLElement | null ?? null;
  if (activeTilt && activeTilt !== tilt) {
    setVars(activeTilt, { '--rx': '0deg', '--ry': '0deg' });
    activeTilt = null;
  }
  if (tilt) {
    const rect = tilt.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setVars(tilt, {
      '--rx': `${((0.5 - py) * 9).toFixed(2)}deg`,
      '--ry': `${((px - 0.5) * 11).toFixed(2)}deg`,
    });
    activeTilt = tilt;
  }

  const spot = target?.closest?.('[data-spot], [data-tilt]') as HTMLElement | null ?? null;
  if (spot) {
    const rect = spot.getBoundingClientRect();
    setVars(spot, {
      '--sx': `${(event.clientX - rect.left).toFixed(0)}px`,
      '--sy': `${(event.clientY - rect.top).toFixed(0)}px`,
    });
  }

  const magnet = target?.closest?.('[data-magnetic]') as HTMLElement | null ?? null;
  if (activeMagnet && activeMagnet !== magnet) {
    setVars(activeMagnet, { '--mx': '0px', '--my': '0px' });
    activeMagnet = null;
  }
  if (magnet) {
    const rect = magnet.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.28;
    setVars(magnet, {
      '--mx': `${Math.max(-12, Math.min(12, dx)).toFixed(1)}px`,
      '--my': `${Math.max(-10, Math.min(10, dy)).toFixed(1)}px`,
    });
    activeMagnet = magnet;
  }
});

// Scroll state with hysteresis so the header does not flicker near the threshold.
const root = document.documentElement;
let ticking = false;
const updateScroll = () => {
  const y = window.scrollY;
  const max = root.scrollHeight - window.innerHeight;
  root.style.setProperty('--progress', String(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0));
  if (!root.hasAttribute('data-scrolled') && y > 48) root.setAttribute('data-scrolled', '');
  else if (root.hasAttribute('data-scrolled') && y < 16) root.removeAttribute('data-scrolled');
  ticking = false;
};
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateScroll);
  }
}, { passive: true });
window.addEventListener('resize', updateScroll);
updateScroll();
