import { useMediaQuery } from './use-media-query';

/**
 * `true` when the user has asked the OS/browser to reduce motion.
 * Updates live if the preference changes while the page is open; `false` on
 * the server (built on useSyncExternalStore via useMediaQuery).
 * JS-driven animation must branch on this; CSS is covered by globals.css.
 */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
