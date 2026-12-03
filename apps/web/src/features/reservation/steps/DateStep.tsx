import { MISSION_LAUNCH_DATES } from '@veyra/shared';
import { formatLaunchDate } from '@/lib/format';
import { ChoiceCard } from '../ChoiceCard';
import { FieldError } from '../FieldError';
import { MISSION_LENGTH_DAYS, WINDOW_NOTES, returnDateOf } from '../reservation-content';
import { fieldId } from '../reservation-model';
import { StepShell } from '../StepShell';
import type { StepProps } from './step-props';

export function DateStep({ flow, headingRef, onNext }: StepProps) {
  const error = flow.errors.missionDate;
  const errorId = `${fieldId('missionDate')}-error`;

  return (
    <StepShell
      step={0}
      title="Choose your launch window."
      lede={`Four windows in the 2031 season. Each mission is ${MISSION_LENGTH_DAYS} days aboard, launch to splashdown.`}
      headingRef={headingRef}
      onSubmit={onNext}
      submitLabel="Continue"
    >
      <fieldset>
        <legend className="sr-only">Launch window</legend>
        <FieldError id={errorId} message={error} className="mb-4" />
        <div className="grid gap-3 sm:grid-cols-2">
          {MISSION_LAUNCH_DATES.map((date, index) => (
            <ChoiceCard
              key={date}
              id={index === 0 ? fieldId('missionDate') : undefined}
              name="missionDate"
              value={date}
              checked={flow.draft.missionDate === date}
              onSelect={() => flow.setDate(date)}
              invalid={Boolean(error)}
              describedBy={error ? errorId : undefined}
            >
              <span className="block pr-8 font-mono text-micro tracking-eyebrow text-titanium uppercase">
                Window {String(index + 1).padStart(2, '0')} · {WINDOW_NOTES[date]}
              </span>
              <span className="mt-4 block font-display text-title text-ivory tabular-nums">
                {formatLaunchDate(date)}
              </span>
              <span className="mt-1 block font-mono text-small text-titanium tabular-nums">
                Returns {formatLaunchDate(returnDateOf(date))}
              </span>
            </ChoiceCard>
          ))}
        </div>
      </fieldset>
    </StepShell>
  );
}
