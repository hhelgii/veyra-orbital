import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

let mediaQueryList: MediaQueryList | null = null;

function getMediaQueryList(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  mediaQueryList ??= window.matchMedia(QUERY);
  return mediaQueryList;
}

function subscribe(onChange: () => void): () => void {
  const mql = getMediaQueryList();
  if (!mql) return () => {};
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

function getSnapshot(): boolean {
  return getMediaQueryList()?.matches ?? false;
}

/** No window on the server: assume full motion; the client corrects on hydrate. */
function getServerSnapshot(): boolean {
  return false;
}

/**
 * `true` when the user has asked the OS/browser to reduce motion.
 * Updates live if the preference changes while the page is open.
 * JS-driven animation must branch on this; CSS is covered by globals.css.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
