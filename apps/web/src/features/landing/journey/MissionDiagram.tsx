import { m, useTransform, type MotionValue } from 'motion/react';
import { useId } from 'react';
import { cx } from '@/lib/cx';
import { interpolate } from './journey-content';

/*
 * Schematic of the mission (drawn on a 480×480 grid, viewBox cropped to the
 * drawing, 8:5): Earth at the centre, a tilted
 * low-Earth orbit around it, the launch climb, and the re-entry arc. Every
 * moving part is derived from `progress` (see journey-content.ts).
 */
const C = 240;
const EARTH_R = 96;
const ORBIT_RX = 190;
const ORBIT_RY = 64;
const TILT_DEG = -16;
const TILT = (TILT_DEG * Math.PI) / 180;

/** Screen position of the orbit at angle θ (degrees, y-down). */
function orbitPoint(thetaDeg: number): { x: number; y: number; behindEarth: boolean } {
  const t = (thetaDeg * Math.PI) / 180;
  const lx = ORBIT_RX * Math.cos(t);
  const ly = ORBIT_RY * Math.sin(t);
  const x = lx * Math.cos(TILT) - ly * Math.sin(TILT);
  const y = lx * Math.sin(TILT) + ly * Math.cos(TILT);
  // The upper half of the tilted ellipse (local y < 0) passes behind the globe.
  const behindEarth = ly < 0 && Math.hypot(x, y) < EARTH_R + 6;
  return { x: C + x, y: C + y, behindEarth };
}

// Orbit as a path starting at insertion (θ = 180°) so it "draws" from there.
const ORBIT_PATH = `M ${-ORBIT_RX} 0 A ${ORBIT_RX} ${ORBIT_RY} 0 1 1 ${ORBIT_RX} 0 A ${ORBIT_RX} ${ORBIT_RY} 0 1 1 ${-ORBIT_RX} 0`;
// Pad (on the globe) → orbit insertion at θ = 180°, arriving along the orbit's tangent.
const LAUNCH_PATH = 'M 184.9 318.6 C 150.5 367.7, 78.5 366.2, 57.4 292.4';
// Orbit at θ = 0° → splashdown, leaving along the orbit's tangent.
const REENTRY_PATH = 'M 422.6 187.6 C 440.2 249.1, 396 296.7, 330.2 272.8';

/** Station laps the orbit 2.5 times across Orbit + Station, ending at θ = 0° for re-entry. */
const markerAngle = (p: number) => 180 + interpolate(p, [0.25, 0.75], [0, 900]);

export interface MissionDiagramProps {
  progress: MotionValue<number>;
  className?: string;
}

export function MissionDiagram({ progress, className }: MissionDiagramProps) {
  const id = useId();
  const earthClip = `${id}-earth`;
  const frontClip = `${id}-front`;

  const launchDraw = useTransform(progress, [0.02, 0.23], [0, 1]);
  const orbitDraw = useTransform(progress, [0.25, 0.45], [0, 1]);
  const reentryDraw = useTransform(progress, [0.77, 0.97], [0, 1]);
  const reentryOpacity = useTransform(progress, [0.75, 0.77], [0, 1]);
  const launchOpacity = useTransform(progress, [0, 0.02, 0.8, 0.9], [0, 1, 1, 0.35]);

  const markerX = useTransform(progress, (p) => orbitPoint(markerAngle(p)).x);
  const markerY = useTransform(progress, (p) => orbitPoint(markerAngle(p)).y);
  const markerOpacity = useTransform(progress, (p) => {
    if (p < 0.24 || p > 0.8) return 0;
    const fade = interpolate(p, [0.24, 0.27, 0.76, 0.8], [0, 1, 1, 0]);
    return orbitPoint(markerAngle(p)).behindEarth ? fade * 0.2 : fade;
  });

  // Day/night terminator sweeps two full turns during the Station chapter.
  const terminatorRotate = useTransform(progress, [0.5, 0.75], [24, 24 + 720]);
  const splashOpacity = useTransform(progress, [0.95, 1], [0, 1]);

  return (
    <svg
      viewBox="40 125 400 250"
      aria-hidden="true"
      className={cx('overflow-visible', className)}
      fill="none"
    >
      <defs>
        <clipPath id={earthClip}>
          <circle cx={C} cy={C} r={EARTH_R} />
        </clipPath>
        <clipPath id={frontClip}>
          <rect x={-ORBIT_RX - 20} y={0} width={(ORBIT_RX + 20) * 2} height={ORBIT_RY + 20} />
        </clipPath>
      </defs>

      {/* Orbit, full (its far side is hidden by the globe drawn next) */}
      <g transform={`translate(${C} ${C}) rotate(${TILT_DEG})`}>
        <path d={ORBIT_PATH} className="stroke-line" strokeWidth={1} />
        <m.path d={ORBIT_PATH} className="stroke-atmosphere" strokeWidth={1.25} style={{ pathLength: orbitDraw }} />
      </g>

      {/* Globe */}
      <circle cx={C} cy={C} r={EARTH_R + 5} className="stroke-atmosphere/25" strokeWidth={1} />
      <circle cx={C} cy={C} r={EARTH_R} className="fill-hull stroke-atmosphere/60" strokeWidth={1.25} />
      <g clipPath={`url(#${earthClip})`} className="stroke-line-strong" strokeWidth={0.75}>
        <ellipse cx={C} cy={C} rx={EARTH_R} ry={30} />
        <ellipse cx={C} cy={C} rx={EARTH_R} ry={64} />
        <ellipse cx={C} cy={C} rx={30} ry={EARTH_R} />
        <ellipse cx={C} cy={C} rx={64} ry={EARTH_R} />
        <line x1={C - EARTH_R} y1={C} x2={C + EARTH_R} y2={C} />
        {/* Motion rotates SVG groups about their bounding-box centre; the
            transparent spacer makes that box symmetric about the globe. */}
        <m.g style={{ rotate: terminatorRotate }}>
          <rect x={C - EARTH_R - 4} y={C - EARTH_R - 4} width={EARTH_R * 2 + 8} height={EARTH_R * 2 + 8} className="fill-none stroke-none" />
          <rect x={C - EARTH_R - 4} y={C - EARTH_R - 4} width={EARTH_R + 4} height={EARTH_R * 2 + 8} className="fill-atmosphere/10 stroke-none" />
          <line x1={C} y1={C - EARTH_R} x2={C} y2={C + EARTH_R} className="stroke-solar/60" strokeWidth={1} />
        </m.g>
      </g>

      {/* Orbit, near side, redrawn over the globe */}
      <g transform={`translate(${C} ${C}) rotate(${TILT_DEG})`} clipPath={`url(#${frontClip})`}>
        <m.path d={ORBIT_PATH} className="stroke-atmosphere" strokeWidth={1.25} style={{ pathLength: orbitDraw }} />
      </g>

      {/* Launch climb */}
      <circle cx={184.9} cy={318.6} r={2.5} className="fill-titanium" />
      <m.path d={LAUNCH_PATH} className="stroke-ivory" strokeWidth={1.25} style={{ pathLength: launchDraw, opacity: launchOpacity }} />

      {/* Re-entry */}
      <m.path
        d={REENTRY_PATH}
        className="stroke-solar"
        strokeWidth={1.5}
        strokeLinecap="round"
        style={{ pathLength: reentryDraw, opacity: reentryOpacity }}
      />
      <m.circle cx={330.2} cy={272.8} r={3} className="fill-solar" style={{ opacity: splashOpacity }} />

      {/* Station */}
      <m.g style={{ opacity: markerOpacity }}>
        <m.circle cx={markerX} cy={markerY} r={9} className="stroke-solar/40" strokeWidth={1} />
        <m.circle cx={markerX} cy={markerY} r={3.5} className="fill-solar" />
      </m.g>
    </svg>
  );
}
