import { useEffect } from 'react';

/** Stop re-aligning after this long, even if the layout is still settling. */
const SETTLE_MS = 2000;

/**
 * Scrolls to the URL's #fragment once the client-rendered page exists.
 *
 * The browser tries to scroll to the fragment before React has rendered, so
 * links like /#missions would otherwise open at the top. Lazily mounted
 * sections can still change the page height afterwards, so the target is
 * re-aligned on each size change of `container` until the layout settles,
 * the time limit passes, or the visitor scrolls or presses a key themselves.
 */
export function useInitialHashScroll(container: { current: HTMLElement | null }): void {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const root = container.current;
    if (!id || !root) return;

    const align = () => {
      // 'instant': no smooth animation (html sets scroll-behavior: smooth).
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };

    const observer = new ResizeObserver(align);
    const stop = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
        window.removeEventListener(type, stop);
      }
    };
    const timer = window.setTimeout(stop, SETTLE_MS);
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
      window.addEventListener(type, stop, { passive: true });
    }

    align();
    observer.observe(root);
    return stop;
  }, [container]);
}
