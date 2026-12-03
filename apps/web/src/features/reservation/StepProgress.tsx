import { cx } from '@/lib/cx';
import { STEPS, type StepIndex } from './reservation-model';

export interface StepProgressProps {
  current: StepIndex;
  /** Completed steps become links back to themselves (false once reserved). */
  canRevisit: boolean;
  onSelect: (step: StepIndex) => void;
  className?: string;
}

/**
 * The four steps: a segmented bar on small screens, a vertical list on
 * desktop. Completed steps can be revisited; the draft is kept.
 */
export function StepProgress({ current, canRevisit, onSelect, className }: StepProgressProps) {
  return (
    <nav aria-label="Reservation progress" className={className}>
      <ol className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-0">
        {STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const number = (
            <span className={cx('font-mono text-micro tabular-nums', active || done ? 'text-solar' : 'text-titanium')}>
              {String(index + 1).padStart(2, '0')}
            </span>
          );
          const label = (
            <span className={cx('hidden sm:inline', active ? 'text-ivory' : 'text-titanium')}>{step.label}</span>
          );
          const shared = cx(
            'flex min-h-11 w-full items-center gap-3 border-t-2 pt-2 text-left text-small',
            'lg:border-t-0 lg:border-l-2 lg:px-4 lg:py-2',
            active ? 'border-solar' : done ? 'border-solar/50' : 'border-line-strong',
          );

          return (
            <li key={step.id} aria-current={active ? 'step' : undefined}>
              {done && canRevisit ? (
                <button
                  type="button"
                  onClick={() => onSelect(index as StepIndex)}
                  className={cx(shared, 'transition-colors duration-(--duration-interaction) hover:border-solar [&:hover>span]:text-ivory')}
                >
                  {number}
                  {label}
                  <span className="sr-only">
                    {/* Below sm the visible label is hidden; keep the name for AT. */}
                    <span className="sm:hidden">{step.label}</span> (completed, edit)
                  </span>
                </button>
              ) : (
                <div className={shared}>
                  {number}
                  {label}
                  <span className="sr-only">
                    <span className="sm:hidden">{step.label}</span>
                    {done ? ' (completed)' : active ? ' (current step)' : ''}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {/* Small screens: name the current step under the bar. */}
      <p aria-hidden="true" className="mt-3 text-small text-ivory sm:hidden">
        {STEPS[current].label}
      </p>
    </nav>
  );
}
