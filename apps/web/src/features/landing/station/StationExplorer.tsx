import { CABIN_TIER_CATALOG } from '@veyra/shared';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { cx } from '@/lib/cx';
import { STATION_MODULES, type ModuleId, type StationModule } from './station-content';
import { StationDiagram } from './StationDiagram';

function ModulePanel({ module }: { module: StationModule }) {
  const tier = module.tier ? CABIN_TIER_CATALOG[module.tier] : null;
  return (
    <>
      <p className="font-mono text-eyebrow tracking-eyebrow uppercase">
        <span className="text-solar tabular-nums">{module.index}</span>
        <span className="ml-3 text-titanium">{module.kind}</span>
      </p>
      <h3 className="mt-5 font-display text-display-md text-balance text-ivory">{module.name}</h3>
      <p className="mt-5 max-w-[48ch] text-body-lg text-pretty text-titanium">{module.body}</p>

      <dl className="mt-8 grid grid-cols-2 gap-x-6 font-mono text-small sm:grid-cols-4 lg:grid-cols-2">
        {module.specs.map(([label, value]) => (
          <div key={label} className="border-t border-line pt-3 pb-4">
            <dt className="text-micro tracking-eyebrow text-titanium uppercase">{label}</dt>
            <dd className="mt-1 text-ivory tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-6 text-small text-titanium">
        {tier ? (
          <>
            Private to{' '}
            {/* Points to the tier cards rather than straight to booking:
                the explorer is for looking around. */}
            <a
              href="#missions"
              className="text-ivory underline decoration-line-strong underline-offset-4 transition-colors duration-(--duration-interaction) ease-standard hover:decoration-ivory"
            >
              {tier.name}
            </a>{' '}
            guests.
          </>
        ) : (
          'Shared by every guest aboard.'
        )}
      </p>
    </>
  );
}

/**
 * The interactive centrepiece. One `activeModuleId` drives everything: the
 * module guide (WAI-ARIA tabs: arrow keys, Home/End, automatic activation),
 * the diagram (pointer clicks) and the details panel, so exactly one module is
 * ever highlighted. Hover is a separate, purely visual preview shared by the
 * guide and the diagram.
 */
export function StationExplorer({ className }: { className?: string }) {
  const [activeModuleId, setActiveModuleId] = useState<ModuleId>('deck');
  const [hoveredModuleId, setHoveredModuleId] = useState<ModuleId | null>(null);
  const reducedMotion = useReducedMotion();
  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const tabId = (id: ModuleId) => `${baseId}-tab-${id}`;

  const activeIndex = STATION_MODULES.findIndex((module) => module.id === activeModuleId);
  const active = STATION_MODULES[activeIndex];

  // On narrow screens the guide is a horizontal strip: bring the active item
  // into view by moving the strip only (scrollIntoView could also scroll the
  // page vertically when the selection came from the diagram).
  useEffect(() => {
    const strip = stripRef.current;
    const tab = tabRefs.current[activeIndex];
    if (!strip || !tab || strip.scrollWidth <= strip.clientWidth) return;
    const margin = 48; // clear of the strip's edge fade
    const start = tab.offsetLeft - margin;
    const end = tab.offsetLeft + tab.offsetWidth + margin - strip.clientWidth;
    const left = strip.scrollLeft > start ? start : strip.scrollLeft < end ? end : null;
    if (left === null) return;
    strip.scrollTo({ left: Math.max(0, left), behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [activeIndex, reducedMotion]);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = STATION_MODULES.length - 1;
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    const module = STATION_MODULES[next];
    if (!module) return;
    setActiveModuleId(module.id);
    tabRefs.current[next]?.focus();
  }

  if (!active) return null;

  return (
    <div className={className}>
      {/* Module guide: a scrollable strip on small screens, a 7-column index on desktop. */}
      <div
        ref={stripRef}
        role="tablist"
        aria-label="Station modules"
        className={cx(
          'relative -mx-gutter flex gap-1 overflow-x-auto px-gutter pr-12 pb-2',
          '[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]',
          'lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 lg:[mask-image:none]',
        )}
      >
        {STATION_MODULES.map((module, index) => {
          const isActive = module.id === activeModuleId;
          const isHovered = !isActive && module.id === hoveredModuleId;
          return (
            <button
              key={module.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={tabId(module.id)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveModuleId(module.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              onPointerEnter={() => setHoveredModuleId(module.id)}
              onPointerLeave={() => setHoveredModuleId(null)}
              className={cx(
                'flex min-h-11 shrink-0 items-center gap-3 border-t-2 px-3 pt-2 text-left text-small whitespace-nowrap',
                'lg:flex-col lg:items-start lg:gap-1 lg:px-0 lg:pt-4 lg:whitespace-normal',
                'transition-[border-color,color] duration-(--duration-interaction) ease-standard',
                isActive ? 'border-solar text-ivory'
                : isHovered ? 'border-line-strong text-ivory'
                : 'border-line text-titanium',
              )}
            >
              <span className={cx('font-mono text-micro tabular-nums', isActive ? 'text-solar' : 'text-titanium')}>
                {module.index}
              </span>
              {module.name}
            </button>
          );
        })}
      </div>

      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="lg:col-span-7">
          <StationDiagram
            activeModuleId={activeModuleId}
            hoveredModuleId={hoveredModuleId}
            onSelect={setActiveModuleId}
            onHover={setHoveredModuleId}
          />
        </div>

        <div
          key={active.id}
          id={panelId}
          role="tabpanel"
          aria-labelledby={tabId(active.id)}
          tabIndex={0}
          // Tallest module at each width, so switching never shifts the page below.
          className="min-h-[29rem] motion-safe:animate-rise motion-safe:[animation-duration:var(--duration-ui)] sm:min-h-[21rem] lg:col-span-5 lg:min-h-[29rem]"
        >
          <ModulePanel module={active} />
        </div>
      </div>
    </div>
  );
}
