import { m, useTransform, type MotionValue } from 'motion/react';
import { cx } from '@/lib/cx';
import { formatTelemetry } from './journey-content';

const FIELDS = [
  { key: 'day', label: 'Mission day' },
  { key: 'altitude', label: 'Altitude' },
  { key: 'velocity', label: 'Velocity' },
  { key: 'sunrises', label: 'Sunrises' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];

/**
 * Live readout derived from `progress`. Values are MotionValues rendered as
 * text by Motion, so scrolling updates them without React re-renders.
 */
export function JourneyTelemetry({
  progress,
  className,
}: {
  progress: MotionValue<number>;
  className?: string;
}) {
  const values: Record<FieldKey, MotionValue<string>> = {
    day: useTransform(progress, formatTelemetry.day),
    altitude: useTransform(progress, formatTelemetry.altitude),
    velocity: useTransform(progress, formatTelemetry.velocity),
    sunrises: useTransform(progress, formatTelemetry.sunrises),
  };

  return (
    <dl className={cx('grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4', className)}>
      {FIELDS.map((field) => (
        <div key={field.key} className="border-t border-line pt-3">
          <dt className="font-mono text-micro tracking-eyebrow text-titanium uppercase">{field.label}</dt>
          <dd className="mt-1 font-mono text-small text-atmosphere tabular-nums">
            <m.span>{values[field.key]}</m.span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
