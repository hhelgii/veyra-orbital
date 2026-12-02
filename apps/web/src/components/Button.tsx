import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { cx } from '@/lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'lg';

interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  className?: string;
}

type ButtonAsButton = ButtonOwnProps &
  Omit<ComponentPropsWithRef<'button'>, keyof ButtonOwnProps> & {
    href?: undefined;
    /**
     * Shows a progress indicator and blocks activation while keeping the
     * button focusable (unlike `disabled`, which would drop keyboard focus
     * mid-submit).
     */
    loading?: boolean;
  };

type ButtonAsLink = ButtonOwnProps &
  Omit<ComponentPropsWithRef<'a'>, keyof ButtonOwnProps> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const base =
  'group/button relative inline-flex min-h-11 shrink-0 items-center justify-center gap-3 ' +
  'font-sans font-medium whitespace-nowrap select-none ' +
  'transition-[background-color,border-color,color,opacity] duration-(--duration-interaction) ease-standard ' +
  'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solar ' +
  'disabled:cursor-not-allowed disabled:opacity-40 aria-busy:cursor-progress';

const variants: Record<ButtonVariant, string> = {
  primary:
    'rounded-pill bg-solar text-void not-disabled:hover:bg-solar-bright',
  secondary:
    'rounded-pill border border-line-strong text-ivory ' +
    'not-disabled:hover:border-ivory/40 not-disabled:hover:bg-ivory/5',
  ghost: 'text-ivory',
};

const sizes: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: { md: 'h-11 px-6 text-small', lg: 'h-14 px-8 text-body' },
  secondary: { md: 'h-11 px-6 text-small', lg: 'h-14 px-8 text-body' },
  ghost: { md: 'h-11 text-small', lg: 'h-14 text-body' },
};

function isLink(props: ButtonProps): props is ButtonAsLink {
  return typeof props.href === 'string';
}

function Label({ variant, children }: { variant: ButtonVariant; children: ReactNode }) {
  if (variant !== 'ghost') return <>{children}</>;

  // Ghost: a faint resting underline, with a solid one drawn in on hover/focus.
  // The draw is a transform transition, disabled under reduced motion.
  return (
    <span
      className={cx(
        'relative',
        'before:absolute before:inset-x-0 before:-bottom-1 before:h-px before:bg-line-strong',
        'after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-current',
        'after:transition-transform after:duration-(--duration-ui) after:ease-out-quint',
        'group-hover/button:after:scale-x-100 group-focus-visible/button:after:scale-x-100',
        'group-disabled/button:after:scale-x-0',
        'motion-reduce:after:transition-none',
      )}
    >
      {children}
    </span>
  );
}

function Spinner() {
  // Under reduced motion the global CSS stops the rotation; the static ring
  // plus aria-busy still communicate progress.
  return (
    <span
      aria-hidden="true"
      className="size-3.5 animate-spin rounded-pill border-[1.5px] border-current border-t-transparent"
    />
  );
}

/**
 * Renders an `<a>` when `href` is given, otherwise a `<button type="button">`.
 * Native attributes are forwarded (including `ref`, which React 19 passes as a prop).
 */
export function Button(props: ButtonProps) {
  const variant = props.variant ?? 'primary';
  const size = props.size ?? 'md';
  const classes = cx(base, variants[variant], sizes[variant][size], props.className);

  if (isLink(props)) {
    const {
      variant: _variant,
      size: _size,
      className: _className,
      children,
      ...anchorProps
    } = props;

    return (
      <a {...anchorProps} className={classes}>
        <Label variant={variant}>{children}</Label>
      </a>
    );
  }

  const {
    variant: _variant,
    size: _size,
    className: _className,
    href: _href,
    loading = false,
    type = 'button',
    onClick,
    children,
    ...buttonProps
  } = props;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      // Also blocks implicit form submission while a request is in flight.
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...buttonProps}
      type={type}
      onClick={handleClick}
      aria-busy={loading || undefined}
      aria-disabled={loading || buttonProps['aria-disabled'] || undefined}
      className={classes}
    >
      {loading && <Spinner />}
      <Label variant={variant}>{children}</Label>
      {loading && <span className="sr-only">(in progress)</span>}
    </button>
  );
}
