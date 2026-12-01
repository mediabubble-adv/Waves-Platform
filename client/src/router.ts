// Client-side navigation for same-site links.
// Page changes run inside the View Transitions API when the browser supports it, so the
// old and new pages can be animated together. Browsers without it, and reduced-motion users,
// get an immediate page change. Other links keep their normal behaviour.

type Apply = (path: string) => void;
type VTDocument = Document & { startViewTransition?: (update: () => void) => unknown };

let applyPath: Apply | null = null;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const currentPath = () => window.location.pathname + window.location.search;

// Called once by the app root with a setter that commits the new page synchronously.
export const bindRouter = (apply: Apply) => {
  applyPath = apply;
};

const scrollToHash = (hash: string) => {
  if (!hash) {
    window.scrollTo(0, 0);
    return;
  }
  document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
};

const swap = (update: () => void, path: string, hash = '') => {
  const commit = () => {
    update();
    applyPath?.(path);
    scrollToHash(hash);
  };
  const doc = document as VTDocument;
  if (doc.startViewTransition && !reduced()) doc.startViewTransition(commit);
  else commit();
};

// Navigate to a same-site address. Returns false when the link should be left to the browser.
export function navigate(href: string): boolean {
  const next = new URL(href, window.location.href);
  if (next.origin !== window.location.origin || !applyPath) return false;
  const path = next.pathname + next.search;
  if (path === currentPath()) {
    scrollToHash(next.hash);
    return true;
  }
  swap(() => window.history.pushState(null, '', path + next.hash), path, next.hash);
  return true;
}

// Back and forward buttons: the history has already changed, so only the page needs to follow.
export function syncFromHistory() {
  swap(() => undefined, currentPath());
}
