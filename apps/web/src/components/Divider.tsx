import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface DividerProps {
  /** Optional mono readout, e.g. "51.6° INCLINATION". Read by assistive tech as normal text. */
  label?: ReactNode;
  labelPosition?: 'start' | 'center' | 'end';
  tone?: 'default' | 'strong';
  className?: string;
}

/** Hairline rule. Without a label it is a semantic <hr>. */
export function Divider({
  label,
  labelPosition = 'start',
  tone = 'default',
  className,
}: DividerProps) {
  const lineColor = tone === 'strong' ? 'bg-line-strong' : 'bg-line';

  if (!label) {
    return <hr className={cx('h-px w-full border-0', lineColor, className)} />;
  }

  const line = <span aria-hidden="true" className={cx('h-px min-w-6 flex-1', lineColor)} />;

  return (
    <div className={cx('flex w-full items-center gap-4', className)}>
      {labelPosition !== 'start' && line}
      <span className="shrink-0 font-mono text-micro tracking-eyebrow text-graphite uppercase tabular-nums">
        {label}
      </span>
      {labelPosition !== 'end' && line}
    </div>
  );
}
