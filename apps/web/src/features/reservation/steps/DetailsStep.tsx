import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { fieldId, type GuestField } from '../reservation-model';
import { StepShell } from '../StepShell';
import type { StepProps } from './step-props';

const SPECIAL_REQUESTS_MAX = 1000;

export function DetailsStep({ flow, headingRef, onNext, onBack }: StepProps) {
  const { draft, errors, submission } = flow;
  const submitting = submission.status === 'submitting';

  /** Shared wiring for each text field. */
  const field = (name: GuestField) => ({
    id: fieldId(name),
    name,
    value: draft[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => flow.setField(name, event.target.value),
  });

  const serverError =
    submission.status === 'error' ? (
      <div role="alert" className="rounded-sharp border border-danger/60 bg-hull p-5 sm:p-6">
        <p className="text-small text-ivory">{submission.message}</p>
        <Button variant="secondary" className="mt-4" onClick={onNext}>
          Try again
        </Button>
      </div>
    ) : null;

  return (
    <StepShell
      step={2}
      title="Tell us who is flying."
      lede="The lead guest’s details. Our mission concierge uses them to arrange medical review and pre-flight preparation, and for nothing else."
      headingRef={headingRef}
      onSubmit={onNext}
      onBack={onBack}
      submitLabel="Request reservation"
      submitting={submitting}
      status={serverError}
    >
      {/* Locked while the request is in flight; the submit button keeps focus. */}
      <fieldset disabled={submitting} className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
        <legend className="sr-only">Lead guest</legend>
        <TextField {...field('firstName')} label="First name" autoComplete="given-name" maxLength={80} />
        <TextField {...field('lastName')} label="Last name" autoComplete="family-name" maxLength={80} />
        <TextField
          {...field('email')}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          maxLength={160}
        />
        <TextField
          {...field('phone')}
          label="Phone, with country code"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={32}
        />
        <TextField
          {...field('country')}
          label="Country or region of residence"
          autoComplete="country-name"
          maxLength={80}
          className="sm:col-span-2"
        />
        <TextField
          {...field('specialRequests')}
          multiline
          optional
          label="Special requests"
          hint={`Dietary needs, accessibility, an occasion to mark aboard. Up to ${SPECIAL_REQUESTS_MAX} characters.`}
          maxLength={SPECIAL_REQUESTS_MAX}
          rows={4}
          className="sm:col-span-2"
        />
      </fieldset>
    </StepShell>
  );
}
