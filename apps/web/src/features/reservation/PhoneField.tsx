import { DIAL_CODES, findDialRegion } from '@veyra/shared';
import { cx } from '@/lib/cx';
import { fieldId } from './reservation-model';

/** Alphabetical, so typing a country's first letter in the native picker finds it. */
const OPTIONS = [...DIAL_CODES].sort((a, b) => a.country.localeCompare(b.country, 'en'));

const frame =
  'h-12 rounded-sharp border bg-hull transition-[border-color] duration-(--duration-interaction) ease-standard';

interface PhoneFieldProps {
  region: string;
  number: string;
  regionError?: string;
  numberError?: string;
  onRegionChange: (region: string) => void;
  onNumberChange: (value: string) => void;
  className?: string;
}

/**
 * Country dial code + local number. The dial code is a native <select>
 * (keyboard, screen reader and mobile pickers for free) shown compactly as
 * "GB +44"; the number is a plain tel input. Both are combined into one E.164
 * number before validation.
 */
export function PhoneField({
  region,
  number,
  regionError,
  numberError,
  onRegionChange,
  onNumberChange,
  className,
}: PhoneFieldProps) {
  const regionId = fieldId('phoneRegion');
  const numberId = fieldId('phone');
  const hintId = `${numberId}-hint`;
  const regionErrorId = regionError ? `${regionId}-error` : undefined;
  const numberErrorId = numberError ? `${numberId}-error` : undefined;
  const selected = findDialRegion(region);

  return (
    <div className={className}>
      <label htmlFor={numberId} className="block text-small text-ivory">
        Phone
      </label>

      <div className="mt-2 flex gap-2">
        {/* The select sits invisibly over its compact label: native behaviour, custom look. */}
        <div
          className={cx(
            frame,
            'relative flex w-30 shrink-0 items-center justify-between gap-2 px-4 hover:border-ivory/30',
            'has-[:focus-visible]:border-solar has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-solar',
            regionError ? 'border-danger' : 'border-line-strong',
          )}
        >
          <span aria-hidden="true" className={cx('font-mono text-small tabular-nums', selected ? 'text-ivory' : 'text-titanium')}>
            {selected ? (
              <>
                <span className="text-titanium">{selected.region}</span> {selected.dialCode}
              </>
            ) : (
              'Code'
            )}
          </span>
          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0 text-titanium" fill="none">
            <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth={1.25} />
          </svg>
          <select
            id={regionId}
            name="phoneRegion"
            value={region}
            onChange={(event) => onRegionChange(event.target.value)}
            autoComplete="tel-country-code"
            aria-label="Country dial code"
            aria-invalid={regionError ? true : undefined}
            aria-describedby={regionErrorId}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          >
            <option value="" disabled>
              Choose a country code
            </option>
            {OPTIONS.map((entry) => (
              <option key={entry.region} value={entry.region}>
                {entry.country} ({entry.dialCode})
              </option>
            ))}
          </select>
        </div>

        <input
          id={numberId}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          maxLength={24}
          value={number}
          onChange={(event) => onNumberChange(event.target.value)}
          aria-invalid={numberError ? true : undefined}
          aria-describedby={[hintId, numberErrorId].filter(Boolean).join(' ')}
          className={cx(
            frame,
            'block w-full min-w-0 px-4 text-body text-ivory tabular-nums hover:border-ivory/30 focus-visible:border-solar focus-visible:outline-offset-0',
            numberError ? 'border-danger' : 'border-line-strong',
          )}
        />
      </div>

      <p id={hintId} className="mt-2 text-small text-titanium">
        Choose the country code, then your number without it.
      </p>
      {regionError && (
        <p id={regionErrorId} className="mt-2 text-small text-danger">
          {regionError}
        </p>
      )}
      {numberError && (
        <p id={numberErrorId} className="mt-2 text-small text-danger">
          {numberError}
        </p>
      )}
    </div>
  );
}
