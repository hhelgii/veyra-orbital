import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { STATION_MODULES, type ModuleId } from './station-content';

/*
 * Side cross-section of the station (960×420). Zenith (space) is up, Earth is
 * down. Purely visual: it is aria-hidden, and the module guide above it is
 * the accessible control. Pointer users can also click modules here.
 */

interface ModuleShape {
  /** Hit area and outline. */
  rect: { x: number; y: number; w: number; h: number; r: number };
  /** Index label position (inside the module, top-left). */
  label: { x: number; y: number };
  /** Windows and fittings, drawn in the module's colour state. */
  details: ReactNode;
}

const windowClass = 'stroke-atmosphere/70';

const SHAPES: Record<ModuleId, ModuleShape> = {
  node: {
    rect: { x: 84, y: 172, w: 70, h: 56, r: 28 },
    label: { x: 104, y: 205 },
    details: <circle cx={72} cy={200} r={9} className="stroke-line-strong" />,
  },
  cabins: {
    rect: { x: 170, y: 146, w: 168, h: 108, r: 10 },
    label: { x: 182, y: 170 },
    details: [0, 1, 2, 3, 4, 5].map((i) => (
      <circle key={i} cx={200 + i * 22} cy={232} r={5} className={windowClass} />
    )),
  },
  deck: {
    rect: { x: 354, y: 150, w: 186, h: 132, r: 12 },
    label: { x: 366, y: 174 },
    details: <rect x={366} y={258} width={162} height={12} rx={6} className={windowClass} />,
  },
  zenith: {
    rect: { x: 387, y: 76, w: 120, h: 74, r: 10 },
    label: { x: 399, y: 100 },
    details: (
      <>
        <path d="M 417 76 A 30 24 0 0 1 477 76" className={windowClass} />
        <path d="M 447 52 L 447 76 M 427 62 L 434 76 M 467 62 L 460 76" className={windowClass} />
      </>
    ),
  },
  suites: {
    rect: { x: 556, y: 150, w: 160, h: 118, r: 10 },
    label: { x: 568, y: 174 },
    details: [0, 1, 2, 3].map((i) => (
      <rect key={i} x={568 + i * 37} y={246} width={28} height={10} rx={5} className={windowClass} />
    )),
  },
  table: {
    rect: { x: 732, y: 160, w: 92, h: 80, r: 10 },
    label: { x: 744, y: 184 },
    details: <line x1={750} y1={216} x2={806} y2={216} className="stroke-line-strong" />,
  },
  wellness: {
    rect: { x: 838, y: 168, w: 56, h: 64, r: 10 },
    label: { x: 848, y: 192 },
    details: <circle cx={866} cy={214} r={8} className="stroke-line-strong" />,
  },
};

function SolarArray({ x }: { x: number }) {
  return (
    <g className="stroke-line-strong" strokeWidth={1}>
      <rect x={x} y={40} width={26} height={320} rx={2} />
      {Array.from({ length: 15 }, (_, i) => (
        <line key={i} x1={x} y1={60 + i * 20} x2={x + 26} y2={60 + i * 20} />
      ))}
      <line x1={x + 13} y1={40} x2={x + 13} y2={360} />
    </g>
  );
}

export interface StationDiagramProps {
  activeModuleId: ModuleId;
  /** Module under the pointer, here or in the module guide: a preview only. */
  hoveredModuleId: ModuleId | null;
  onSelect: (id: ModuleId) => void;
  onHover: (id: ModuleId | null) => void;
  className?: string;
}

export function StationDiagram({ activeModuleId, hoveredModuleId, onSelect, onHover, className }: StationDiagramProps) {
  return (
    <svg viewBox="0 0 960 420" aria-hidden="true" fill="none" className={cx('w-full', className)}>
      {/* Earth's limb below the station */}
      <path d="M -20 420 Q 480 330 980 420" className="stroke-atmosphere/40" strokeWidth={1.25} />
      <path d="M -20 428 Q 480 338 980 428" className="stroke-atmosphere/15" strokeWidth={6} />
      <text x={480} y={404} textAnchor="middle" className="hidden fill-titanium font-mono sm:block" fontSize={12} letterSpacing="0.2em">
        EARTH
      </text>

      {/* Truss, arrays */}
      <line x1={56} y1={200} x2={904} y2={200} className="stroke-line-strong" strokeWidth={1.5} />
      <SolarArray x={30} />
      <SolarArray x={904} />

      {STATION_MODULES.map((module) => {
        const shape = SHAPES[module.id];
        // Exactly one module is active (gold); hover only previews (ivory).
        const active = module.id === activeModuleId;
        const hovered = !active && module.id === hoveredModuleId;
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
              x={x}
              y={y}
              width={w}
              height={h}
              rx={r}
              strokeWidth={active ? 2 : 1.25}
              className={cx(
                'transition-[fill,stroke] duration-(--duration-ui) ease-standard',
                active ? 'fill-solar-soft stroke-solar' : hovered ? 'fill-ivory/5 stroke-ivory/60' : 'fill-hull stroke-line-strong',
              )}
            />
            <g strokeWidth={1}>{shape.details}</g>
            <text
              x={shape.label.x}
              y={shape.label.y}
              fontSize={13}
              className={cx(
                'hidden font-mono transition-[fill] duration-(--duration-ui) ease-standard sm:block',
                active ? 'fill-solar' : hovered ? 'fill-ivory' : 'fill-titanium',
              )}
            >
              {module.index}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
