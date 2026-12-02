/**
 * The mission, told in four chapters along one progress value p ∈ [0, 1]:
 *
 *   Launch [0, .25] · Orbit [.25, .5] · Station [.5, .75] · Return [.75, 1]
 *
 * The desktop sequence scrubs p with scroll. The stacked layout shows each
 * chapter at its `keyframe` (animating in from `range[0]` when motion is on).
 * Diagram and telemetry are pure functions of p, so both layouts agree.
 */

export interface JourneyChapter {
  id: 'launch' | 'orbit' | 'station' | 'return';
  index: string;
  label: string;
  title: string;
  body: string;
  range: readonly [number, number];
  /** Progress value that best represents the chapter when shown statically. */
  keyframe: number;
}

export const JOURNEY_CHAPTERS: readonly JourneyChapter[] = [
  {
    id: 'launch',
    index: '01',
    label: 'Launch',
    title: 'Eight and a half minutes.',
    body: 'From the pad to orbital velocity in the time it takes to finish a coffee. The sky turns from blue to black, the engines fall silent, and the weight simply lifts.',
    range: [0, 0.25],
    keyframe: 0.25,
  },
  {
    id: 'orbit',
    index: '02',
    label: 'Orbit',
    title: 'Around the world in ninety-two minutes.',
    body: 'At 7.66 kilometres a second, a full lap of the planet takes less time than a film. Six continents pass beneath you before dinner.',
    range: [0.25, 0.5],
    keyframe: 0.5,
  },
  {
    id: 'station',
    index: '03',
    label: 'Station',
    title: 'Sixteen sunrises a day.',
    body: 'Your cabin, the observation deck and the cupola become home for the week. Morning arrives every ninety-two minutes, or whenever you decide it should.',
    range: [0.5, 0.75],
    keyframe: 0.7,
  },
  {
    id: 'return',
    index: '04',
    label: 'Return',
    title: 'A slow, bright descent.',
    body: 'Re-entry wraps the capsule in light for a few quiet minutes. Then parachutes, the sea, and the first breath of salt air you will ever truly notice.',
    range: [0.75, 1],
    keyframe: 1,
  },
];

/** Piecewise-linear interpolation of p over matching input/output stops, clamped. */
export function interpolate(p: number, input: readonly number[], output: readonly number[]): number {
  const first = input[0] ?? 0;
  const last = input[input.length - 1] ?? 1;
  if (p <= first) return output[0] ?? 0;
  if (p >= last) return output[output.length - 1] ?? 0;

  for (let i = 1; i < input.length; i += 1) {
    const x0 = input[i - 1] ?? 0;
    const x1 = input[i] ?? 1;
    if (p <= x1) {
      const y0 = output[i - 1] ?? 0;
      const y1 = output[i] ?? 0;
      return x1 === x0 ? y1 : y0 + ((p - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return output[output.length - 1] ?? 0;
}

export const MISSION_DAYS = 7;
const ORBIT_ALTITUDE_KM = 408;
const ORBIT_VELOCITY_KMS = 7.66;

export interface Telemetry {
  day: number;
  altitudeKm: number;
  velocityKms: number;
  sunrises: number;
}

export function telemetryAt(p: number): Telemetry {
  return {
    day: Math.min(MISSION_DAYS, 1 + Math.floor(interpolate(p, [0.25, 0.95], [0, MISSION_DAYS - 0.001]))),
    altitudeKm: interpolate(p, [0, 0.25, 0.75, 1], [0, ORBIT_ALTITUDE_KM, ORBIT_ALTITUDE_KM, 0]),
    velocityKms: interpolate(p, [0, 0.25, 0.75, 1], [0, ORBIT_VELOCITY_KMS, ORBIT_VELOCITY_KMS, 0]),
    sunrises: Math.floor(interpolate(p, [0.25, 0.95], [0, 109])),
  };
}

export const formatTelemetry = {
  day: (p: number) => `${telemetryAt(p).day} / ${MISSION_DAYS}`,
  altitude: (p: number) => `${Math.round(telemetryAt(p).altitudeKm)} km`,
  velocity: (p: number) => `${telemetryAt(p).velocityKms.toFixed(2)} km/s`,
  sunrises: (p: number) => `${telemetryAt(p).sunrises}`,
};
