import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { STATION_MODULES, type ModuleId, type StationModule } from './station-content';

/*
 * Side cutaway of the station (960×420), drawn like a general-arrangement
 * drawing: hatched hull walls, interior fittings, mono dimension callouts.
 * Zenith (space) is up, Earth is down. Purely visual: it is aria-hidden, and
 * the module guide above it is the accessible control. Pointer users can also
 * click modules here.
 *
 * Light layer: a soft gold glow glides to the active module, and a slow band
 * of daylight passes over the hulls (paused off-screen; a fixed light angle
 * under reduced motion).
 */

const VIEW_W = 960;
const VIEW_H = 420;
/** Hull wall thickness (hatched band inside each outline). */
const WALL = 5;
/** Extra hit area around small modules, so they are easy to tap. */
const HIT_PAD = 8;

type ModuleState = 'idle' | 'hover' | 'active';

interface ModuleShape {
  /** Outline and hit area. */
  rect: { x: number; y: number; w: number; h: number; r: number };
  /** Index label position (inside the module, top-left). */
  label: { x: number; y: number };
  /** Interior fittings, stroked in the module's state colour. */
  interior: ReactNode;
  /** Leader line from the module to its callout, and where the callout sits. */
  leader: string;
  callout: { x: number; y: number; align: 'start' | 'end' };
  /** Spec (by label) quoted in the callout. */
  calloutSpec: string;
}

const glazing = 'stroke-atmosphere/70';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

const SHAPES: Record<ModuleId, ModuleShape> = {
  node: {
    rect: { x: 84, y: 172, w: 70, h: 56, r: 28 },
    label: { x: 104, y: 192 },
    interior: (
      <>
        <circle cx={72} cy={200} r={9} />
        <circle cx={72} cy={200} r={4} />
        <path d="M 138 186 V 214" />
        <path d="M 98 206 H 128" strokeDasharray="2 4" />
      </>
    ),
    leader: 'M 119 228 V 300 H 131',
    callout: { x: 137, y: 300, align: 'start' },
    calloutSpec: 'Docking ports',
  },
  cabins: {
    rect: { x: 170, y: 146, w: 168, h: 108, r: 10 },
    label: { x: 182, y: 170 },
    // Six berths: partitions, a sleep station and a viewport in each.
    interior: range(6).map((i) => {
      const bay = 175 + (158 / 6) * i;
      return (
        <g key={i}>
          {i > 0 && <path d={`M ${bay} 178 V 242`} />}
          <rect x={bay + 7} y={184} width={12} height={30} rx={6} />
          <circle cx={bay + 13} cy={232} r={5} className={glazing} />
        </g>
      );
    }),
    leader: 'M 254 254 V 300 H 266',
    callout: { x: 272, y: 300, align: 'start' },
    calloutSpec: 'Window',
  },
  deck: {
    rect: { x: 354, y: 150, w: 186, h: 132, r: 12 },
    label: { x: 366, y: 174 },
    interior: (
      <>
        <path d="M 404 166 H 524" strokeDasharray="2 5" />
        {[378, 428, 478].map((x) => (
          <path key={x} d={`M ${x} 236 q 16 -16 32 0`} />
        ))}
        <path d="M 366 246 H 528" />
        {/* Earth-facing window wall, glazed and mullioned. */}
        <rect x={366} y={252} width={162} height={16} rx={8} className={cx(glazing, 'fill-atmosphere/10')} />
        {[393, 420, 447, 474, 501].map((x) => (
          <path key={x} d={`M ${x} 252 V 268`} className="stroke-atmosphere/40" />
        ))}
      </>
    ),
    leader: 'M 447 282 V 306 H 459',
    callout: { x: 465, y: 306, align: 'start' },
    calloutSpec: 'Window',
  },
  zenith: {
    rect: { x: 387, y: 76, w: 120, h: 74, r: 10 },
    label: { x: 399, y: 98 },
    interior: (
      <>
        {/* Two levels joined by a stair; the cupola above. */}
        <path d="M 392 113 H 466 M 486 113 H 502" />
        <path d="M 466 113 L 486 141 M 471 120 H 477 M 476 127 H 482 M 481 134 H 487" />
        <rect x={404} y={124} width={40} height={10} rx={5} />
        <path d="M 417 76 A 30 24 0 0 1 477 76" className={glazing} />
        <path d="M 447 52 L 447 76 M 427 62 L 434 76 M 467 62 L 460 76" className={glazing} />
      </>
    ),
    leader: 'M 507 96 H 572',
    callout: { x: 578, y: 96, align: 'start' },
    calloutSpec: 'Window',
  },
  suites: {
    rect: { x: 556, y: 150, w: 160, h: 118, r: 10 },
    label: { x: 568, y: 174 },
    // Four suites, each with a bed and one long panoramic window.
    interior: range(4).map((i) => {
      const bay = 561 + 37.5 * i;
      return (
        <g key={i}>
          {i > 0 && <path d={`M ${bay} 184 V 240`} />}
          <rect x={bay + 6} y={212} width={25} height={8} rx={4} />
          <rect x={bay + 5} y={246} width={27.5} height={10} rx={5} className={glazing} />
        </g>
      );
    }),
    leader: 'M 636 268 V 300 H 648',
    callout: { x: 654, y: 300, align: 'start' },
    calloutSpec: 'Window',
  },
  table: {
    rect: { x: 732, y: 160, w: 92, h: 80, r: 10 },
    label: { x: 744, y: 184 },
    interior: (
      <>
        <rect x={758} y={192} width={58} height={6} rx={2} />
        <path d="M 754 218 H 802 M 778 218 V 230" />
        {[758, 770, 786, 798].map((x) => (
          <circle key={x} cx={x} cy={210} r={3} />
        ))}
      </>
    ),
    leader: 'M 778 240 V 300 H 766',
    callout: { x: 760, y: 300, align: 'end' },
    calloutSpec: 'Seats',
  },
  wellness: {
    rect: { x: 838, y: 168, w: 56, h: 64, r: 10 },
    label: { x: 848, y: 190 },
    interior: (
      <>
        <circle cx={862} cy={210} r={9} />
        <path d="M 882 182 V 222" strokeDasharray="2 3" />
      </>
    ),
    leader: 'M 866 232 V 300 H 854',
    callout: { x: 848, y: 300, align: 'end' },
    calloutSpec: 'Sessions',
  },
};

function calloutText(module: StationModule, specLabel: string) {
  const spec = module.specs.find(([label]) => label === specLabel);
  if (!spec) return null;
  const [label, value] = spec;
  return /^\d+$/.test(value) ? `${value} ${label.toLowerCase()}` : value;
}

/** Rounded-rectangle path, so outer and inner hull outlines can share one evenodd fill. */
function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  return (
    `M ${x + r} ${y} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h - r} ` +
    `A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + h - r} ` +
    `V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`
  );
}

function hullWall({ x, y, w, h, r }: ModuleShape['rect']) {
  return (
    roundedRect(x, y, w, h, r) +
    roundedRect(x + WALL, y + WALL, w - 2 * WALL, h - 2 * WALL, Math.max(2, r - WALL))
  );
}

/** Truss: twin chords with diagonal bracing, visible between the modules. */
const TRUSS = `M 56 196 H 904 M 56 204 H 904 ${range(106)
  .map((i) => `M ${56 + i * 8} ${i % 2 ? 204 : 196} L ${64 + i * 8} ${i % 2 ? 196 : 204}`)
  .join(' ')}`;

const ARRAYS = [30, 904];

function SolarArray({ x, fill }: { x: number; fill: string }) {
  return (
    <g className="stroke-line-strong" strokeWidth={1}>
      <rect x={x} y={40} width={26} height={320} rx={2} fill={fill} />
      {range(15).map((i) => (
        <line key={i} x1={x} y1={60 + i * 20} x2={x + 26} y2={60 + i * 20} />
      ))}
      <line x1={x + 13} y1={40} x2={x + 13} y2={360} />
    </g>
  );
}

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

export interface StationDiagramProps {
  activeModuleId: ModuleId;
  /** Module under the pointer, here or in the module guide: a preview only. */
  hoveredModuleId: ModuleId | null;
  onSelect: (id: ModuleId) => void;
  onHover: (id: ModuleId | null) => void;
  className?: string;
}

export function StationDiagram({ activeModuleId, hoveredModuleId, onSelect, onHover, className }: StationDiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  // SVG ids must be unique on the page and safe inside url(#…).
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `station-${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;

  // The daylight sweep only runs while the diagram is visible.
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver((entries) => {
      setOnScreen(entries.some((entry) => entry.isIntersecting));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const activeShape = SHAPES[activeModuleId];
  const activeModule = STATION_MODULES.find((module) => module.id === activeModuleId);
  const activeCallout = activeModule ? calloutText(activeModule, activeShape.calloutSpec) : null;
  const glow = activeShape.rect;

  const stateOf = (moduleId: ModuleId): ModuleState =>
    moduleId === activeModuleId ? 'active' : moduleId === hoveredModuleId ? 'hover' : 'idle';

  return (
    <div ref={ref} aria-hidden="true" className={cx('relative', className)}>
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} fill="none" className="block w-full">
        <defs>
          {/* Hull hatching, one pattern per state. */}
          {(
            [
              ['idle', 'var(--color-ivory)', 0.14],
              ['hover', 'var(--color-ivory)', 0.32],
              ['active', 'var(--color-solar)', 0.6],
            ] as const
          ).map(([state, color, opacity]) => (
            <pattern
              key={state}
              id={id(`hatch-${state}`)}
              width={5}
              height={5}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1={0} y1={0} x2={0} y2={5} style={{ stroke: color }} strokeOpacity={opacity} strokeWidth={1} />
            </pattern>
          ))}
          {/* Hull volume: lit from above (zenith), falling to shadow on the Earth side. */}
          <linearGradient id={id('hull')} x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} style={{ stopColor: 'var(--color-bay)' }} />
            <stop offset={1} style={{ stopColor: 'var(--color-hull)' }} />
          </linearGradient>
          <linearGradient id={id('array')} x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} style={{ stopColor: 'var(--color-atmosphere)' }} stopOpacity={0.1} />
            <stop offset={1} style={{ stopColor: 'var(--color-atmosphere)' }} stopOpacity={0.02} />
          </linearGradient>
          <radialGradient id={id('glow')}>
            <stop offset={0} style={{ stopColor: 'var(--color-solar)' }} stopOpacity={0.3} />
            <stop offset={0.55} style={{ stopColor: 'var(--color-solar)' }} stopOpacity={0.08} />
            <stop offset={1} style={{ stopColor: 'var(--color-solar)' }} stopOpacity={0} />
          </radialGradient>
          <linearGradient id={id('daylight')} x1={0} y1={0} x2={1} y2={0}>
            <stop offset={0} style={{ stopColor: 'var(--color-ivory)' }} stopOpacity={0} />
            <stop offset={0.5} style={{ stopColor: 'var(--color-ivory)' }} stopOpacity={0.1} />
            <stop offset={1} style={{ stopColor: 'var(--color-ivory)' }} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={id('earth')} x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} style={{ stopColor: 'var(--color-atmosphere)' }} stopOpacity={0.14} />
            <stop offset={1} style={{ stopColor: 'var(--color-atmosphere)' }} stopOpacity={0} />
          </linearGradient>
          <pattern id={id('grid')} width={24} height={24} patternUnits="userSpaceOnUse">
            <path d="M 24 0 H 0 V 24" style={{ stroke: 'var(--color-ivory)' }} strokeOpacity={0.035} strokeWidth={1} />
          </pattern>
          <radialGradient id={id('grid-fade')}>
            <stop offset={0.4} stopColor="#fff" />
            <stop offset={1} stopColor="#000" />
          </radialGradient>
          <mask id={id('grid-mask')}>
            <rect width={VIEW_W} height={VIEW_H} fill={url('grid-fade')} />
          </mask>
          {/* Daylight falls on hulls and arrays only. */}
          <clipPath id={id('hulls')}>
            {STATION_MODULES.map(({ id: moduleId }) => {
              const { x, y, w, h, r } = SHAPES[moduleId].rect;
              return <rect key={moduleId} x={x} y={y} width={w} height={h} rx={r} />;
            })}
            {ARRAYS.map((x) => (
              <rect key={x} x={x} y={40} width={26} height={320} />
            ))}
          </clipPath>
        </defs>

        {/* Construction grid, fading out towards the edges (hidden on small screens). */}
        <rect
          width={VIEW_W}
          height={VIEW_H}
          fill={url('grid')}
          mask={url('grid-mask')}
          className="hidden sm:block"
        />

        {/* Earth's limb and atmosphere below the station. */}
        <path d="M -20 420 Q 480 330 980 420 L 980 440 L -20 440 Z" fill={url('earth')} />
        <path d="M -20 420 Q 480 330 980 420" className="stroke-atmosphere/40" strokeWidth={1.25} />
        <path d="M -20 428 Q 480 338 980 428" className="stroke-atmosphere/15" strokeWidth={6} />
        <text
          x={480}
          y={404}
          textAnchor="middle"
          className="hidden fill-titanium font-mono sm:block"
          fontSize={12}
          letterSpacing="0.2em"
        >
          EARTH
        </text>

        {/* Overall dimension line (hidden on small screens). */}
        <g className="hidden stroke-line-strong sm:block" strokeWidth={1}>
          <path d="M 84 26 H 894 M 84 20 V 32 M 894 20 V 32" />
        </g>

        <path d={TRUSS} className="stroke-line-strong" strokeWidth={1} />
        {ARRAYS.map((x) => (
          <SolarArray key={x} x={x} fill={url('array')} />
        ))}

        {/* Gold glow under the active module; glides between modules. */}
        <g
          className="transition-transform duration-[900ms] ease-cinematic"
          style={{
            transform: `translate(${glow.x + glow.w / 2}px, ${glow.y + glow.h / 2}px) scale(${glow.w * 0.85}, ${glow.h * 1.05})`,
          }}
        >
          <circle r={1} fill={url('glow')} />
        </g>

        {STATION_MODULES.map((module) => {
          const shape = SHAPES[module.id];
          const state = stateOf(module.id);
          const { x, y, w, h, r } = shape.rect;

          return (
            <g
              key={module.id}
              onClick={() => onSelect(module.id)}
              onPointerEnter={() => onHover(module.id)}
              onPointerLeave={() => onHover(null)}
              className="cursor-pointer"
            >
              <rect
                x={x - HIT_PAD}
                y={y - HIT_PAD}
                width={w + 2 * HIT_PAD}
                height={h + 2 * HIT_PAD}
                className="fill-transparent"
              />
              <rect x={x} y={y} width={w} height={h} rx={r} fill={url('hull')} />
              {/* State wash: gold when active, a faint ivory preview on hover. */}
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={r}
                className={cx(
                  'transition-[fill-opacity] duration-(--duration-ui) ease-standard',
                  state === 'hover' ? 'fill-ivory' : 'fill-solar',
                )}
                fillOpacity={state === 'active' ? 0.1 : state === 'hover' ? 0.04 : 0}
              />
              <path
                d={hullWall(shape.rect)}
                fillRule="evenodd"
                fill={url(`hatch-${state}`)}
                className="hidden sm:block"
              />
              <g
                strokeWidth={1}
                className={cx(
                  'transition-[stroke] duration-(--duration-ui) ease-standard',
                  state === 'active' ? 'stroke-solar/80' : state === 'hover' ? 'stroke-ivory/60' : 'stroke-titanium/40',
                )}
              >
                {shape.interior}
              </g>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={r}
                strokeWidth={state === 'active' ? 1.75 : 1.25}
                className={cx(
                  'transition-[stroke] duration-(--duration-ui) ease-standard',
                  state === 'active' ? 'stroke-solar' : state === 'hover' ? 'stroke-ivory/60' : 'stroke-line-strong',
                )}
              />
              <text
                x={shape.label.x}
                y={shape.label.y}
                fontSize={13}
                className={cx(
                  'hidden font-mono transition-[fill] duration-(--duration-ui) ease-standard sm:block',
                  state === 'active' ? 'fill-solar' : state === 'hover' ? 'fill-ivory' : 'fill-titanium',
                )}
              >
                {module.index}
              </text>
            </g>
          );
        })}

        {/* Daylight: one slow pass per "orbit"; a fixed angle under reduced motion. */}
        <g clipPath={url('hulls')} className="pointer-events-none">
          <rect
            x={-260}
            y={0}
            width={260}
            height={VIEW_H}
            fill={url('daylight')}
            className="motion-safe:animate-daylight"
            style={{
              transform: 'translateX(620px)',
              // Start mid-pass, so light is already on the hulls when the section appears.
              animationDelay: '-40s',
              animationPlayState: onScreen ? 'running' : 'paused',
            }}
          />
        </g>

        {/* Active callout leader, redrawn on each selection (hidden on small screens). */}
        <path
          key={activeModuleId}
          d={activeShape.leader}
          pathLength={1}
          strokeDasharray={1}
          strokeWidth={1}
          className="pointer-events-none hidden stroke-solar/70 motion-safe:animate-draw sm:block"
        />
      </svg>

      {/* Annotations in HTML, so they stay a legible size at every width. */}
      <div className="pointer-events-none absolute inset-0 hidden font-mono text-micro tracking-eyebrow uppercase sm:block">
        <p
          className="absolute -translate-x-1/2 -translate-y-1/2 bg-void px-3 text-titanium tabular-nums"
          style={{ left: pct(489, VIEW_W), top: pct(26, VIEW_H) }}
        >
          48 m pressurised
        </p>
        <p
          className="absolute -translate-y-1/2 text-titanium tabular-nums"
          style={{ left: pct(24, VIEW_W), top: pct(372, VIEW_H) }}
        >
          LEO · 408 km
        </p>
        {activeModule && activeCallout && (
          <div
            key={activeModuleId}
            className={cx(
              'absolute -translate-y-1/2 whitespace-nowrap motion-safe:animate-rise',
              activeShape.callout.align === 'end' && '-translate-x-full text-right',
            )}
            style={{ left: pct(activeShape.callout.x, VIEW_W), top: pct(activeShape.callout.y, VIEW_H) }}
          >
            <p className="text-titanium">
              {activeModule.index} · {activeShape.calloutSpec}
            </p>
            <p className="mt-1 text-solar tabular-nums">{activeCallout}</p>
          </div>
        )}
      </div>
    </div>
  );
}
