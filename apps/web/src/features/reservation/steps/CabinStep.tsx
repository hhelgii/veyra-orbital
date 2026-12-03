import { CABIN_TIERS, CABIN_TIER_CATALOG, calculateReservationTotalUsd } from '@veyra/shared';
import { TIER_PRESENTATION } from '@/features/landing/tier-content';
import { formatUsd } from '@/lib/format';
import { ChoiceCard } from '../ChoiceCard';
import { FieldError } from '../FieldError';
import { fieldId } from '../reservation-model';
import { StepShell } from '../StepShell';
import type { StepProps } from './step-props';

export function CabinStep({ flow, headingRef, onNext, onBack }: StepProps) {
  const { cabinTier, guestCount } = flow.draft;
  const tier = cabinTier ? CABIN_TIER_CATALOG[cabinTier] : null;
  const tierError = flow.errors.cabinTier;
  const guestError = flow.errors.guestCount;
  const tierErrorId = `${fieldId('cabinTier')}-error`;
  const guestErrorId = `${fieldId('guestCount')}-error`;
  const guestHintId = `${fieldId('guestCount')}-hint`;

  return (
    <StepShell
      step={1}
      title="Choose your cabin."
      lede="Every guest shares the observation deck, The Table and the wellness module. Your tier sets where you sleep, and how much of the planet you see from it."
      headingRef={headingRef}
      onSubmit={onNext}
      onBack={onBack}
      submitLabel="Continue"
    >
      <fieldset>
        <legend className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Cabin tier</legend>
        <FieldError id={tierErrorId} message={tierError} className="mt-3" />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {CABIN_TIERS.map((id, index) => {
            const meta = CABIN_TIER_CATALOG[id];
            const presentation = TIER_PRESENTATION[id];
            return (
              <ChoiceCard
                key={id}
                id={index === 0 ? fieldId('cabinTier') : undefined}
                name="cabinTier"
                value={id}
                checked={cabinTier === id}
                onSelect={() => flow.setTier(id)}
                invalid={Boolean(tierError)}
                describedBy={tierError ? tierErrorId : undefined}
                className="flex flex-col"
              >
                <span className="block pr-8 font-display text-title text-ivory">{meta.name}</span>
                <span className="mt-3 block text-small text-pretty text-titanium">{presentation.tagline}</span>
                <span className="mt-auto block pt-6 font-mono text-small text-ivory tabular-nums">
                  {formatUsd(meta.basePriceUsd)}
                  <span className="text-titanium"> / guest</span>
                </span>
                <span className="mt-1 block font-mono text-micro tracking-eyebrow text-titanium uppercase">
                  {presentation.livingSpace} · Up to {meta.maxGuests} guests
                </span>
              </ChoiceCard>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-12" aria-describedby={guestHintId}>
        <legend className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Guests</legend>
        <p id={guestHintId} className="mt-3 text-small text-titanium">
          {tier
            ? `The ${tier.name} hosts up to ${tier.maxGuests} guests, including you.`
            : 'Choose a cabin first: party size depends on the tier.'}
        </p>
        <FieldError id={guestErrorId} message={guestError} className="mt-3" />
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: tier?.maxGuests ?? 1 }, (_, i) => i + 1).map((count) => (
            <ChoiceCard
              key={count}
              id={count === 1 ? fieldId('guestCount') : undefined}
              variant="pill"
              name="guestCount"
              value={String(count)}
              checked={Boolean(tier) && guestCount === count}
              onSelect={() => flow.setGuests(count)}
              disabled={!tier}
              invalid={Boolean(guestError)}
              describedBy={guestError ? guestErrorId : undefined}
            >
              {count} {count === 1 ? 'guest' : 'guests'}
            </ChoiceCard>
          ))}
        </div>
        {/* Always mounted, so the first estimate is announced too. */}
        <div aria-live="polite">
          {cabinTier && tier && (
            <p className="mt-6 font-mono text-small text-titanium tabular-nums">
              Estimated total{' '}
              <span className="text-ivory">{formatUsd(calculateReservationTotalUsd(cabinTier, guestCount))}</span>
              {' '}({guestCount} × {formatUsd(tier.basePriceUsd)})
            </p>
          )}
        </div>
      </fieldset>
    </StepShell>
  );
}
