import { m, useTransform, type MotionValue } from 'motion/react';
import { useId } from 'react';
import { cx } from '@/lib/cx';
import { interpolate } from './journey-content';

/*
 * Schematic of the mission (drawn on a 480×480 grid, viewBox cropped to the
 * drawing, 3:2): a softly lit Earth at the centre (axis leaning left), a tilted
 * low-Earth orbit around it, the launch climb, and the re-entry arc. Every
 * moving part is derived from `progress` (see journey-content.ts).
 */
const C = 240;
const EARTH_R = 140;
const ORBIT_RX = 212;
const ORBIT_RY = 80;
const TILT_DEG = -24;
/** Lean of the globe's graticule (degrees, negative = to the left). */
const AXIS_DEG = -20;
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
/** Point on the globe's limb in direction (dx, dy). */
function onLimb(dx: number, dy: number): { x: number; y: number } {
  const n = Math.hypot(dx, dy);
  return { x: C + (dx / n) * EARTH_R, y: C + (dy / n) * EARTH_R };
}

/** Unit direction of travel along the orbit (increasing θ) at θ = 0° and 180°. */
const TANGENT_0 = { x: -Math.sin(TILT), y: Math.cos(TILT) };
const TANGENT_180 = { x: Math.sin(TILT), y: -Math.cos(TILT) };

const PAD = onLimb(-0.574, 0.819);
const SPLASH = onLimb(0.94, 0.342);
const INSERTION = orbitPoint(180);
const DEORBIT = orbitPoint(0);
const f = (n: number) => n.toFixed(1);

// Pad (on the globe) → orbit insertion at θ = 180°, arriving along the orbit's tangent.
const LAUNCH_PATH = `M ${f(PAD.x)} ${f(PAD.y)} C ${f(PAD.x - 0.574 * 70)} ${f(PAD.y + 0.819 * 70)}, ${f(INSERTION.x - TANGENT_180.x * 88)} ${f(INSERTION.y - TANGENT_180.y * 88)}, ${f(INSERTION.x)} ${f(INSERTION.y)}`;
// Orbit at θ = 0° → splashdown, leaving along the orbit's tangent.
const REENTRY_PATH = `M ${f(DEORBIT.x)} ${f(DEORBIT.y)} C ${f(DEORBIT.x + TANGENT_0.x * 50)} ${f(DEORBIT.y + TANGENT_0.y * 50)}, ${f(SPLASH.x + 0.94 * 80)} ${f(SPLASH.y + 0.342 * 80)}, ${f(SPLASH.x)} ${f(SPLASH.y)}`;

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
  const bodyGradient = `${id}-body`;
  const haloGradient = `${id}-halo`;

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
      viewBox="0 90 480 320"
      aria-hidden="true"
      className={cx('overflow-visible', className)}
      fill="none"
    >
      <defs>
        <clipPath id={earthClip}>
          <circle cx={C} cy={C} r={EARTH_R} />
        </clipPath>
        {/* Sunlit from the upper left: indigo atmosphere fading through violet into the hull. */}
        <radialGradient id={bodyGradient} cx={C - 40} cy={C - 50} r={EARTH_R * 1.45} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--color-atmosphere)', stopOpacity: 0.26 }} />
          <stop offset="0.45" style={{ stopColor: 'var(--color-nebula)', stopOpacity: 0.09 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-hull)', stopOpacity: 0 }} />
        </radialGradient>
        {/* Soft atmospheric halo just outside the limb. */}
        <radialGradient id={haloGradient} cx={C} cy={C} r={EARTH_R + 40} gradientUnits="userSpaceOnUse">
          <stop offset={EARTH_R / (EARTH_R + 40)} style={{ stopColor: 'var(--color-atmosphere)', stopOpacity: 0.12 }} />
          <stop offset="0.88" style={{ stopColor: 'var(--color-nebula)', stopOpacity: 0.04 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-nebula)', stopOpacity: 0 }} />
        </radialGradient>
        <clipPath id={frontClip}>
          <rect x={-ORBIT_RX - 20} y={0} width={(ORBIT_RX + 20) * 2} height={ORBIT_RY + 20} />
        </clipPath>
      </defs>

      {/* Orbit, full (its far side is hidden by the globe drawn next) */}
      <g transform={`translate(${C} ${C}) rotate(${TILT_DEG})`}>
        <path d={ORBIT_PATH} className="stroke-line" strokeWidth={1} />
        <m.path d={ORBIT_PATH} className="stroke-atmosphere/70" strokeWidth={1.25} style={{ pathLength: orbitDraw }} />
      </g>

      {/* Globe */}
      <circle cx={C} cy={C} r={EARTH_R + 40} fill={`url(#${haloGradient})`} />
      <circle cx={C} cy={C} r={EARTH_R + 6} className="stroke-atmosphere/15" strokeWidth={1} />
      <circle cx={C} cy={C} r={EARTH_R} className="fill-hull" />
      <circle cx={C} cy={C} r={EARTH_R} fill={`url(#${bodyGradient})`} className="stroke-atmosphere/50" strokeWidth={1} />
      <g clipPath={`url(#${earthClip})`} className="stroke-atmosphere/20" strokeWidth={0.75}>
        <g transform={`rotate(${AXIS_DEG} ${C} ${C})`}>
        <ellipse cx={C} cy={C} rx={EARTH_R} ry={30} />
        <ellipse cx={C} cy={C} rx={EARTH_R} ry={64} />
        <ellipse cx={C} cy={C} rx={30} ry={EARTH_R} />
        <ellipse cx={C} cy={C} rx={64} ry={EARTH_R} />
        <line x1={C - EARTH_R} y1={C} x2={C + EARTH_R} y2={C} />
        {/* Motion rotates SVG groups about their bounding-box centre; the
            transparent spacer makes that box symmetric about the globe. */}
        <m.g style={{ rotate: terminatorRotate }}>
          <rect x={C - EARTH_R - 4} y={C - EARTH_R - 4} width={EARTH_R * 2 + 8} height={EARTH_R * 2 + 8} className="fill-none stroke-none" />
          <rect x={C - EARTH_R - 4} y={C - EARTH_R - 4} width={EARTH_R + 4} height={EARTH_R * 2 + 8} className="fill-atmosphere/12 stroke-none" />
          <line x1={C} y1={C - EARTH_R} x2={C} y2={C + EARTH_R} className="stroke-solar/70" strokeWidth={1} />
        </m.g>
        </g>
      </g>

      {/* Orbit, near side, redrawn over the globe */}
      <g transform={`translate(${C} ${C}) rotate(${TILT_DEG})`} clipPath={`url(#${frontClip})`}>
        <m.path d={ORBIT_PATH} className="stroke-atmosphere/70" strokeWidth={1.25} style={{ pathLength: orbitDraw }} />
      </g>

      {/* Launch climb */}
      <circle cx={PAD.x} cy={PAD.y} r={2.5} className="fill-ivory" />
      <m.path d={LAUNCH_PATH} className="stroke-ivory" strokeWidth={1.25} style={{ pathLength: launchDraw, opacity: launchOpacity }} />

      {/* Re-entry */}
      <m.path
        d={REENTRY_PATH}
        className="stroke-solar"
        strokeWidth={1.5}
        strokeLinecap="round"
        style={{ pathLength: reentryDraw, opacity: reentryOpacity }}
      />
      <m.circle cx={SPLASH.x} cy={SPLASH.y} r={3} className="fill-solar" style={{ opacity: splashOpacity }} />

      {/* Station */}
      <m.g style={{ opacity: markerOpacity }}>
        <m.circle cx={markerX} cy={markerY} r={9} className="stroke-solar/40" strokeWidth={1} />
        <m.circle cx={markerX} cy={markerY} r={3.5} className="fill-solar" />
      </m.g>
    </svg>
  );
}
