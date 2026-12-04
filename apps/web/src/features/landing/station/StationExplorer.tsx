import { CABIN_TIERS, CABIN_TIER_CATALOG, type CabinTier } from '@veyra/shared';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { cx } from '@/lib/cx';
import { STATION_MODULES, TIER_MODULE, type ModuleId, type StationModule } from './station-content';
import { StationDiagram } from './StationDiagram';

type TierFilter = CabinTier | 'ALL';

const TIER_OPTIONS: ReadonlyArray<{ value: TierFilter; label: string }> = [
  { value: 'ALL', label: 'All modules' },
  ...CABIN_TIERS.map((tier) => ({ value: tier, label: CABIN_TIER_CATALOG[tier].name })),
];

function TierFilterControl({ value, onChange }: { value: TierFilter; onChange: (next: TierFilter) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Where you would stay</legend>
      {/* Native radios: arrow-key navigation and form semantics for free. */}
      <div className="mt-3 flex flex-wrap gap-2">
        {TIER_OPTIONS.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cx(
                'inline-flex min-h-11 cursor-pointer items-center rounded-pill border px-4 text-small',
                'transition-[background-color,border-color,color] duration-(--duration-interaction) ease-standard',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solar',
                checked
                  ? 'border-solar bg-solar-soft text-ivory'
                  : 'border-line-strong text-titanium hover:border-ivory/40 hover:text-ivory',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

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

      <dl className="mt-8 grid grid-cols-2 gap-x-6 font-mono text-small sm:grid-cols-4">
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
 * The interactive centrepiece. Modules are WAI-ARIA tabs (arrow keys,
 * Home/End, automatic activation); the diagram mirrors the selection and
 * accepts pointer clicks; the tier filter jumps to and highlights that
 * tier's private module.
 */
export function StationExplorer({ className }: { className?: string }) {
  const [selectedId, setSelectedId] = useState<ModuleId>('deck');
  const [tierFilter, setTierFilter] = useState<TierFilter>('ALL');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const tabId = (id: ModuleId) => `${baseId}-tab-${id}`;

  const selected = STATION_MODULES.find((module) => module.id === selectedId) ?? STATION_MODULES[0];
  const tierModuleId = tierFilter === 'ALL' ? null : TIER_MODULE[tierFilter];

  function changeTier(next: TierFilter) {
    setTierFilter(next);
    if (next !== 'ALL') setSelectedId(TIER_MODULE[next]);
  }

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
    setSelectedId(module.id);
    tabRefs.current[next]?.focus();
  }

  if (!selected) return null;

  return (
    <div className={className}>
      <TierFilterControl value={tierFilter} onChange={changeTier} />

      <div className="mt-10 border-y border-line py-8 lg:py-12">
        <StationDiagram selectedId={selectedId} tierModuleId={tierModuleId} onSelect={setSelectedId} />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Tabs: a scrollable row on small screens, a vertical list on desktop. */}
        <div
          role="tablist"
          aria-label="Station modules"
          className="-mx-gutter flex gap-1 overflow-x-auto px-gutter pb-2 lg:col-span-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
        >
          {STATION_MODULES.map((module, index) => {
            const isSelected = module.id === selectedId;
            return (
              <button
                key={module.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                id={tabId(module.id)}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedId(module.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cx(
                  'flex min-h-11 shrink-0 items-center gap-3 border-b px-3 text-left text-small whitespace-nowrap lg:border-b-0 lg:border-l lg:px-4 lg:py-2',
                  'transition-[border-color,color] duration-(--duration-interaction) ease-standard',
                  isSelected
                    ? 'border-solar text-ivory'
                    : 'border-line text-titanium hover:border-line-strong hover:text-ivory',
                )}
              >
                <span className={cx('font-mono text-micro tabular-nums', isSelected ? 'text-solar' : 'text-titanium')}>
                  {module.index}
                </span>
                {module.name}
              </button>
            );
          })}
        </div>

        <div
          key={selected.id}
          id={panelId}
          role="tabpanel"
          aria-labelledby={tabId(selected.id)}
          tabIndex={0}
          className="motion-safe:animate-rise motion-safe:[animation-duration:var(--duration-ui)] lg:col-span-8"
        >
          <ModulePanel module={selected} />
        </div>
      </div>
    </div>
  );
}
