// Same-site link clicks go through the client router, so the wave reveal in wave-transition.ts plays.
// Left to the browser: new-tab and modified clicks, downloads, external links, and clicks another handler
// already took (e.g. the homepage split, which runs its own sweep before it navigates).
import { navigate } from './router';

const isSameSiteLink = (anchor: HTMLAnchorElement) => {
  if (anchor.target && anchor.target !== '_self') return false;
  if (anchor.hasAttribute('download')) return false;
  const next = new URL(anchor.href, window.location.href);
  return next.origin === window.location.origin;
};

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null | undefined;
  if (!anchor || !isSameSiteLink(anchor)) return;
  if (navigate(anchor.href)) event.preventDefault();
});
