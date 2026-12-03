import type { FormEvent, ReactNode, Ref } from 'react';
import { Button } from '@/components/Button';
import { STEPS, type StepIndex } from './reservation-model';

export interface StepShellProps {
  step: StepIndex;
  title: string;
  lede?: ReactNode;
  /** Receives the heading, which takes focus whenever the step changes. */
  headingRef: Ref<HTMLHeadingElement>;
  onSubmit: () => void;
  onBack?: () => void;
  submitLabel: string;
  submitting?: boolean;
  /** Rendered between the fields and the actions (e.g. a server error). */
  status?: ReactNode;
  children: ReactNode;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * One input step: a numbered heading, its fields, and Back / Continue.
 * Each step is its own <form> so Enter submits it, with native validation
 * off in favour of the shared Zod schema.
 */
export function StepShell({
  step,
  title,
  lede,
  headingRef,
  onSubmit,
  onBack,
  submitLabel,
  submitting = false,
  status,
  children,
}: StepShellProps) {
  const headingId = `reservation-step-${STEPS[step].id}`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form noValidate aria-labelledby={headingId} onSubmit={handleSubmit}>
      <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
        <span className="text-solar tabular-nums">Step {pad(step + 1)}</span>
        <span className="tabular-nums"> / {pad(STEPS.length)}</span>
      </p>
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="mt-5 font-display text-display-md text-balance text-ivory outline-none"
      >
        {title}
      </h2>
      {lede && <p className="mt-5 max-w-lede text-body-lg text-pretty text-titanium">{lede}</p>}

      <div className="mt-10">{children}</div>

      {status && <div className="mt-10">{status}</div>}

      <div className="mt-10 flex flex-wrap-reverse items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-8">
        {onBack ? (
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
