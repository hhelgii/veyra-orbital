import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { apiClient } from '@/lib/api-client';
import { FIELD_ORDER, STEPS, fieldId, type DraftField, type FieldErrors } from './reservation-model';
import { parseTierParam } from './reserve-link';
import { ReservationSummary } from './ReservationSummary';
import { StepProgress } from './StepProgress';
import { CabinStep } from './steps/CabinStep';
import { ConfirmationStep } from './steps/ConfirmationStep';
import { DateStep } from './steps/DateStep';
import { DetailsStep } from './steps/DetailsStep';
import type { StepProps } from './steps/step-props';
import { useReservationFlow } from './use-reservation-flow';

const INPUT_STEPS = [DateStep, CabinStep, DetailsStep] as const;

/**
 * /reserve: the four-step reservation flow. Loaded on demand, so the landing
 * page never ships the form or its validation.
 */
export default function ReservationPage() {
  const [initialTier] = useState(() => parseTierParam(window.location.search));
  const flow = useReservationFlow(initialTier);
  const { step, submission } = flow;
  const reserved = submission.status === 'success';

  // Free API hosting sleeps when idle and takes ~30–50 s to wake. Ping it as
  // soon as the flow opens so it is awake by the time the form is submitted.
  // Best effort: a failure here changes nothing, and submit reports its own.
  useEffect(() => {
    const controller = new AbortController();
    apiClient.getHealth(controller.signal).catch(() => undefined);
    return () => controller.abort();
  }, []);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusField, setFocusField] = useState<DraftField | null>(null);
  const shownStep = useRef(step);

  // A new step: bring its heading into view and focus, so keyboard and screen
  // reader users start at the top of it. Not on first load (Tab must start at
  // the skip link). Compares steps rather than counting renders, so StrictMode's
  // double-run of effects can't steal focus either.
  useEffect(() => {
    document.title = `${STEPS[step].label} · Reserve · VEYRA ORBITAL`;
    if (shownStep.current === step) return;
    shownStep.current = step;
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: 'center' });
  }, [step]);

  // After a failed attempt: focus the first invalid field (once rendered).
  useEffect(() => {
    if (!focusField) return;
    const element = document.getElementById(fieldId(focusField));
    element?.focus({ preventScroll: true });
    element?.scrollIntoView({ block: 'center' });
    setFocusField(null);
  }, [focusField]);

  function focusFirstError(errors: FieldErrors | null) {
    const first = errors ? FIELD_ORDER.find((field) => errors[field]) : undefined;
    if (first) setFocusField(first);
  }

  const onNext = () => {
    if (step === 2) {
      void flow.submit().then(focusFirstError);
    } else {
      focusFirstError(flow.next());
    }
  };
  const onBack = () => {
    if (step > 0 && step < 3) flow.goTo((step - 1) as 0 | 1);
  };

  const stepProps: StepProps = { flow, headingRef, onNext, onBack };
  const InputStep = step < 3 ? INPUT_STEPS[step as 0 | 1 | 2] : null;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="border-b border-line">
        <Container size="wide" className="flex h-16 items-center justify-between gap-6 lg:h-20">
          <a href="/" className="flex min-h-11 items-center font-mono text-small tracking-wordmark text-ivory uppercase">
            Veyra<span className="ml-[0.6em] text-titanium">Orbital</span>
          </a>
          {!reserved && (
            <Button href="/#missions" variant="ghost">
              Exit
            </Button>
          )}
        </Container>
      </header>

      <main id="main" tabIndex={-1} className="pt-12 pb-section outline-none sm:pt-16 lg:pt-20">
        <Container size="wide">
          <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">Reservations · 2031 season</p>
          <h1 className="mt-4 font-display text-display-lg text-balance text-ivory">Reserve your week in orbit.</h1>

          <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 xl:gap-x-20">
            <StepProgress
              current={step}
              canRevisit={!reserved && submission.status !== 'submitting'}
              onSelect={flow.goTo}
              className="lg:col-span-4 lg:row-start-1"
            />

            <div className="min-w-0 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
              {reserved ? (
                <ConfirmationStep record={submission.record} headingRef={headingRef} />
              ) : (
                InputStep && <InputStep {...stepProps} />
              )}
            </div>

            {!reserved && (
              <ReservationSummary draft={flow.draft} className="lg:sticky lg:top-8 lg:col-span-4 lg:row-start-2 lg:self-start" />
            )}
          </div>
        </Container>
      </main>
    </>
  );
}
