import { useEffect, useState, type RefObject } from 'react';

export interface DeferredMountOptions {
  /** How far outside the viewport counts as "near" (IntersectionObserver rootMargin). */
  rootMargin?: string;
  /** Upper bound for waiting on an idle main thread after `load`, in ms. */
  idleTimeout?: number;
  /**
   * false: mount only when `ref` nears the viewport (no idle or hash trigger),
   * for heavy work that does not affect layout, such as a WebGL scene.
   */
  whenIdle?: boolean;
}

/**
 * True once below-the-fold content should be mounted: when `ref` comes near
 * the viewport, or when the page has finished loading and the main thread is
 * idle, whichever happens first. Keeps heavy chunks off the critical path
 * without making a fast scroller wait. Mounts at once when the URL has a hash,
 * so the page layout is final before the browser scrolls to the anchor
 * (unless `whenIdle` is false).
 */
export function useDeferredMount(
  ref: RefObject<Element | null>,
  { rootMargin = '25% 0px', idleTimeout = 2000, whenIdle = true }: DeferredMountOptions = {},
): boolean {
  const [ready, setReady] = useState(
    () => whenIdle && typeof window !== 'undefined' && window.location.hash.length > 1,
  );

  useEffect(() => {
    if (ready) return;
    let done = false;
    const mount = () => {
      if (done) return;
      done = true;
      setReady(true);
    };

    const element = ref.current;
    let observer: IntersectionObserver | undefined;
    if (element && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && mount(), { rootMargin });
      observer.observe(element);
    }

    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const scheduleIdle = () => {
      // DOM typings declare requestIdleCallback as always present; Safari lacks it.
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(mount, { timeout: idleTimeout });
      } else {
        timerId = setTimeout(mount, idleTimeout);
      }
    };
    if (whenIdle) {
      if (document.readyState === 'complete') scheduleIdle();
      else window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      done = true;
      observer?.disconnect();
      window.removeEventListener('load', scheduleIdle);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [ready, ref, rootMargin, idleTimeout, whenIdle]);

  return ready;
}
