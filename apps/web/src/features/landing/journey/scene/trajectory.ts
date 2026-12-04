/**
 * Mission geometry for the 3D journey, as pure functions of progress p ∈ [0, 1]
 * (same chapter ranges as journey-content.ts). Units are arbitrary: a small
 * luminous Earth with comparatively wide orbits, like an astronomical diagram.
 *
 * The craft's path lies in the equatorial plane (y = 0) and is written in
 * polar form r(θ), with θ increasing along the flight:
 *
 *   Launch   θ 0 → ½π        pad (r 0.6) rising to the parking orbit (r 1.25)
 *   Orbit    θ ½π → 1½π      Hohmann-style transfer, r 1.25 → 2.0
 *   Station  θ 1½π → +300°   flying with the station on its ring (r 2.0)
 *   Return   → +180°         re-entry ellipse back down to the surface
 */

export const R_EARTH = 0.6;
export const R_PARKING = 1.25;
export const R_STATION = 2.0;

const DEG = Math.PI / 180;

/** θ at each chapter boundary: pad, insertion, rendezvous, de-orbit, splashdown. */
export const CHAPTER_THETA = [0, 90 * DEG, 270 * DEG, 570 * DEG, 750 * DEG] as const;
const [, INSERTION, RENDEZVOUS, DEORBIT, SPLASH] = CHAPTER_THETA;

/** Transfer ellipse: periapsis R_PARKING at INSERTION, apoapsis R_STATION at RENDEZVOUS. */
const TRANSFER = ellipse(R_PARKING, R_STATION);
/** Re-entry ellipse: apoapsis R_STATION at DEORBIT, periapsis on the surface at SPLASH. */
const REENTRY = ellipse(R_EARTH, R_STATION);

function ellipse(periapsis: number, apoapsis: number) {
  const a = (periapsis + apoapsis) / 2;
  const e = (apoapsis - periapsis) / (apoapsis + periapsis);
  return { a, e };
}

/** Orbit radius at angle θ measured from periapsis. */
function conic({ a, e }: { a: number; e: number }, fromPeriapsis: number): number {
  return (a * (1 - e * e)) / (1 + e * Math.cos(fromPeriapsis));
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Gentle ease-in-out, so motion settles at each chapter boundary. */
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Distance from the centre along the flight path at angle θ. */
export function radiusAt(theta: number): number {
  if (theta <= INSERTION) {
    // Steep climb off the pad that levels out exactly at the parking orbit.
    const u = clamp01(theta / INSERTION);
    return R_EARTH + (R_PARKING - R_EARTH) * (1 - (1 - u) * (1 - u));
  }
  if (theta <= RENDEZVOUS) return conic(TRANSFER, theta - INSERTION);
  if (theta <= DEORBIT) return R_STATION;
  return conic(REENTRY, theta - SPLASH);
}

/** Point on the flight path (equatorial plane, y = 0). */
export function pathPoint(theta: number): [number, number, number] {
  const r = radiusAt(theta);
  return [r * Math.cos(theta), 0, r * Math.sin(theta)];
}

export const PATH_END = SPLASH;

/** Chapter index and eased position within it. */
function chapterOf(p: number): { index: number; t: number } {
  const clamped = clamp01(p);
  const index = Math.min(3, Math.floor(clamped * 4));
  return { index, t: easeInOut(clamp01(clamped * 4 - index)) };
}

/** Angle of the trajectory's leading edge (the craft) at progress p. */
export function headTheta(p: number): number {
  const { index, t } = chapterOf(p);
  return lerp(CHAPTER_THETA[index] ?? 0, CHAPTER_THETA[index + 1] ?? PATH_END, t);
}

/**
 * The station's angle on its ring. It approaches during Launch and Orbit,
 * meets the craft at RENDEZVOUS, flies with it through Station, then carries
 * on alone while the craft returns.
 */
export function stationTheta(p: number): number {
  if (p < 0.5) return RENDEZVOUS - (0.5 - p) * 1.6 * Math.PI;
  if (p <= 0.75) return headTheta(p);
  return DEORBIT + (p - 0.75) * 1.2 * Math.PI;
}

/** Camera placement in spherical coordinates around a target point. */
export interface CameraPose {
  azimuth: number;
  elevation: number;
  distance: number;
  targetX: number;
  targetZ: number;
}

/** Launch: low and close, facing the pad. */
const LAUNCH_POSE: CameraPose = { azimuth: 62 * DEG, elevation: 14 * DEG, distance: 6.4, targetX: 0.25, targetZ: 0.2 };

/** One pose per chapter, shown at the chapter's centre. */
const POSES: readonly CameraPose[] = [
  LAUNCH_POSE,
  { azimuth: 20 * DEG, elevation: 24 * DEG, distance: 7.2, targetX: 0, targetZ: -0.1 }, // Orbit: the whole transfer
  { azimuth: -14 * DEG, elevation: 34 * DEG, distance: 7.6, targetX: 0, targetZ: 0 }, // Station: high, looking down on the ring
  { azimuth: 38 * DEG, elevation: 17 * DEG, distance: 6.6, targetX: 0.15, targetZ: 0.1 }, // Return: lower and closer
];

/** Camera pose at progress p: chapter poses blended between chapter centres. */
export function cameraPoseAt(p: number): CameraPose {
  const x = clamp01(p) * 4 - 0.5; // 0 at the first chapter's centre, 3 at the last
  const i = Math.min(2, Math.max(0, Math.floor(x)));
  const t = easeInOut(clamp01(x - i));
  const a = POSES[i] ?? LAUNCH_POSE;
  const b = POSES[i + 1] ?? a;
  return {
    azimuth: lerp(a.azimuth, b.azimuth, t),
    elevation: lerp(a.elevation, b.elevation, t),
    distance: lerp(a.distance, b.distance, t),
    targetX: lerp(a.targetX, b.targetX, t),
    targetZ: lerp(a.targetZ, b.targetZ, t),
  };
}
