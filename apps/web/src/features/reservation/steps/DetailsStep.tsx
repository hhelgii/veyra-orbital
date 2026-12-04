import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { PhoneField } from '../PhoneField';
import { FIELD_ORDER, fieldId, type GuestField } from '../reservation-model';
import { StepShell } from '../StepShell';
import type { StepProps } from './step-props';

const SPECIAL_REQUESTS_MAX = 1000;

export function DetailsStep({ flow, headingRef, onNext, onBack }: StepProps) {
  const { draft, errors, serverErrors, submission } = flow;
  const submitting = submission.status === 'submitting';

  /** Shared wiring for each text field. */
  const field = (name: GuestField) => ({
    id: fieldId(name),
    name,
    value: draft[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => flow.setField(name, event.target.value),
  });

  // Field-level problems from the server (e.g. a duplicate email) are listed
  // with links to their fields, and drop off as each field is edited. Other
  // failures (network, timeout, 5xx) offer a retry instead.
  const flagged = submission.status === 'error' ? FIELD_ORDER.filter((name) => serverErrors[name]) : [];
  const showServerError =
    submission.status === 'error' && (submission.fields.length === 0 || flagged.length > 0);
  const serverError =
    showServerError ? (
      <div role="alert" className="rounded-sharp border border-danger/60 bg-hull p-5 sm:p-6">
        <p className="text-small text-ivory">{submission.message}</p>
        {flagged.length > 0 ? (
          <ul className="mt-3 space-y-1 text-small">
            {flagged.map((name) => (
              <li key={name}>
                <a
                  href={`#${fieldId(name)}`}
                  className="text-danger underline decoration-danger/40 underline-offset-4 hover:decoration-danger"
                >
                  {serverErrors[name]}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <Button variant="secondary" className="mt-4" onClick={onNext}>
            Try again
          </Button>
        )}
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
        <PhoneField
          region={draft.phoneRegion}
          number={draft.phone}
          regionError={errors.phoneRegion}
          numberError={errors.phone}
          onRegionChange={(value) => flow.setField('phoneRegion', value)}
          onNumberChange={(value) => flow.setField('phone', value)}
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
