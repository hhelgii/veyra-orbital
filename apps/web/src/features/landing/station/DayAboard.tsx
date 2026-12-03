import { cx } from '@/lib/cx';
import { DAY_ABOARD } from './station-content';

/** Onboard experiences and views, told as one day in station time. */
export function DayAboard({ className }: { className?: string }) {
  return (
    <div className={cx('grid gap-12 lg:grid-cols-12', className)}>
      <div className="lg:col-span-4">
        <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">Onboard</p>
        <h3 className="mt-5 font-display text-display-md text-balance text-ivory">A day aboard.</h3>
        <p className="mt-5 max-w-[36ch] text-body text-pretty text-titanium">
          Nothing is compulsory. This is simply how a day tends to unfold, in station time.
        </p>
      </div>

      <ol className="grid border-t border-line sm:grid-cols-2 sm:gap-x-12 lg:col-span-8">
        {DAY_ABOARD.map((entry) => (
          <li key={entry.time} className="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-line py-6">
            <time className="font-mono text-small text-atmosphere tabular-nums">{entry.time}</time>
            <div>
              <h4 className="text-body text-ivory">{entry.title}</h4>
              <p className="mt-2 text-small text-pretty text-titanium">{entry.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
