import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface SectionHeadingProps {
  /** Short eyebrow label, e.g. "Orbit". Rendered in mono caps. */
  eyebrow: string;
  /** Optional chapter index, e.g. "02". */
  index?: string;
  title: ReactNode;
  lede?: ReactNode;
  /** Heading level. Keep the page hierarchy h1 → h2 → h3. */
  as?: 'h1' | 'h2' | 'h3';
  size?: 'xl' | 'lg' | 'md';
  align?: 'start' | 'center';
  /** id for the heading, for `aria-labelledby` on the parent section. */
  id?: string;
  className?: string;
}

const titleSizes = {
  xl: 'text-display-xl',
  lg: 'text-display-lg',
  md: 'text-display-md',
} as const;

export function SectionHeading({
  eyebrow,
  index,
  title,
  lede,
  as: Heading = 'h2',
  size = 'lg',
  align = 'start',
  id,
  className,
}: SectionHeadingProps) {
  const centered = align === 'center';

  return (
    <div className={cx('flex flex-col', centered && 'items-center text-center', className)}>
      <p className="flex items-center gap-3 font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
        {index && <span className="text-solar tabular-nums">{index}</span>}
        {index && <span aria-hidden="true" className="h-px w-8 bg-line-strong" />}
        <span>{eyebrow}</span>
      </p>

      <Heading
        id={id}
        className={cx('mt-6 font-display font-normal text-balance text-ivory', titleSizes[size])}
      >
        {title}
      </Heading>

      {lede && (
        <p className="mt-6 max-w-lede text-body-lg text-pretty text-titanium">{lede}</p>
      )}
    </div>
  );
}
