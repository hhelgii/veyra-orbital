import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { cx } from '@/lib/cx';

export interface NavLink {
  href: string;
  label: string;
}

export interface NavigationProps {
  links: NavLink[];
  cta: NavLink;
  brandHref?: string;
}

/** Must match the `lg:` breakpoint used below (Tailwind default 64rem). */
const DESKTOP_QUERY = '(min-width: 64rem)';

/**
 * Fixed site header. Transparent over the top of the page; switches to a
 * hull surface with a hairline once scrolled (detected by an
 * IntersectionObserver sentinel, so no per-frame scroll handler).
 *
 * Below `lg` the links collapse into a disclosure menu that closes on Escape,
 * on link click and when the viewport grows to desktop, returning focus to
 * the menu button. Page scroll is locked only while the menu is open.
 */
export function Navigation({ links, cta, brandHref = '#top' }: NavigationProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(([entry]) => {
      setScrolled(entry ? !entry.isIntersecting : false);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (!restoreFocus) return;
    // Deferred one frame: activating an in-page link runs the hash navigation
    // after this handler, and the browser resets focus to <body> during it.
    requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeMenu(true);
    }
    function handleBreakpoint(event: MediaQueryListEvent) {
      if (event.matches) closeMenu(false);
    }

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';

    document.addEventListener('keydown', handleKeyDown);
    desktop.addEventListener('change', handleBreakpoint);

    return () => {
      root.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      desktop.removeEventListener('change', handleBreakpoint);
    };
  }, [open, closeMenu]);

  const solid = scrolled || open;

  return (
    <>
      {/* Scroll sentinel: once it leaves the viewport, the header turns solid. */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-6 w-px"
      />

      <header
        className={cx(
          'fixed inset-x-0 top-0 z-50 border-b',
          'transition-[background-color,border-color] duration-(--duration-ui) ease-standard',
          solid
            ? 'border-line bg-hull/90 backdrop-blur-md'
            : 'border-transparent bg-transparent',
        )}
      >
        {/* One landmark for the bar and the mobile menu panel, so the links
            are inside "Primary" navigation at every breakpoint. */}
        <nav aria-label="Primary">
          <div className="mx-auto flex h-16 w-full max-w-wide items-center justify-between gap-6 px-gutter lg:h-20">
            <a
              href={brandHref}
              className="flex min-h-11 items-center font-mono text-small tracking-wordmark text-ivory uppercase"
            >
              Veyra<span className="ml-[0.6em] text-titanium">Orbital</span>
            </a>

            <ul className="hidden items-center gap-10 lg:flex">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-small text-titanium transition-colors duration-(--duration-interaction) ease-standard hover:text-ivory"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2">
              {/* A quiet text link, a shade brighter than the section links:
                  always within reach, never competing with the page. */}
              <a
                href={cta.href}
                className="hidden min-h-11 items-center text-small text-ivory transition-colors duration-(--duration-interaction) ease-standard hover:text-solar-bright lg:flex"
              >
                {cta.label}
              </a>

              <button
                ref={toggleRef}
                type="button"
                aria-expanded={open}
                aria-controls={menuId}
                onClick={() => setOpen((value) => !value)}
                className="-mr-3 flex min-h-11 min-w-11 items-center gap-3 px-3 font-mono text-eyebrow tracking-eyebrow text-ivory uppercase lg:hidden"
              >
                <span>Menu</span>
                <span aria-hidden="true" className="relative block h-3 w-5">
                  <span
                    className={cx(
                      'absolute left-0 block h-px w-5 bg-current transition-transform duration-(--duration-ui) ease-out-quint',
                      open ? 'top-1.5 rotate-45' : 'top-0.5',
                    )}
                  />
                  <span
                    className={cx(
                      'absolute left-0 block h-px w-5 bg-current transition-transform duration-(--duration-ui) ease-out-quint',
                      open ? 'top-1.5 -rotate-45' : 'top-2.5',
                    )}
                  />
                </span>
              </button>
            </div>
          </div>

          <div
            id={menuId}
            hidden={!open}
            className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-hull lg:hidden"
          >
            <ul className="flex flex-col px-gutter py-8">
              {links.map((link) => (
                <li key={link.href} className="border-b border-line">
                  <a
                    href={link.href}
                    onClick={() => closeMenu(true)}
                    className="flex min-h-16 items-center font-display text-title text-ivory"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="px-gutter pb-10">
              <Button
                href={cta.href}
                variant="secondary"
                size="lg"
                className="w-full"
                onClick={() => closeMenu(true)}
              >
                {cta.label}
              </Button>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}
