import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface ChoiceCardProps {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  /** id for the native radio (the first option of a group carries the field id). */
  id?: string;
  /** Error message id(s), so the error is read when a radio is focused. */
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
  /** `card`: a large option tile; `pill`: a compact rounded option. */
  variant?: 'card' | 'pill';
  className?: string;
  children: ReactNode;
}

/**
 * A native radio inside a styled label. The radio is visually hidden but keeps
 * group semantics, arrow-key navigation and form behaviour; the label shows
 * the selection and the keyboard focus ring.
 */
export function ChoiceCard({
  name,
  value,
  checked,
  onSelect,
  id,
  describedBy,
  invalid = false,
  disabled = false,
  variant = 'card',
  className,
  children,
}: ChoiceCardProps) {
  return (
    <label
      className={cx(
        'relative cursor-pointer border',
        'transition-[background-color,border-color,color] duration-(--duration-interaction) ease-standard',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solar',
        'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40',
        variant === 'card' ? 'block rounded-sharp p-5 sm:p-6' : 'inline-flex min-h-11 items-center rounded-pill px-5 text-small',
        checked
          ? 'border-solar bg-solar-soft text-ivory'
          : cx(
              invalid ? 'border-danger' : 'border-line-strong',
              'text-titanium not-has-[:disabled]:hover:border-ivory/40 not-has-[:disabled]:hover:text-ivory',
            ),
        className,
      )}
    >
      <input
        type="radio"
        id={id}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="sr-only"
      />
      {variant === 'card' && (
        // Selection indicator: a hairline ring that fills with solar.
        <span
          aria-hidden="true"
          className={cx(
            'absolute top-5 right-5 grid size-4 place-items-center rounded-pill border sm:top-6 sm:right-6',
            checked ? 'border-solar' : 'border-line-strong',
          )}
        >
          {checked && <span className="size-2 rounded-pill bg-solar" />}
        </span>
      )}
      {children}
    </label>
  );
}
