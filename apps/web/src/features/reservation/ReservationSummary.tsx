import { CABIN_TIER_CATALOG, calculateReservationTotalUsd } from '@veyra/shared';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { formatLaunchDate, formatUsd } from '@/lib/format';
import { returnDateOf } from './reservation-content';
import type { ReservationDraft } from './reservation-model';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-line py-3">
      <dt className="font-mono text-micro tracking-eyebrow text-titanium uppercase">{label}</dt>
      <dd className="text-right text-small text-ivory tabular-nums">{children}</dd>
    </div>
  );
}

function Pending() {
  return (
    <>
      <span aria-hidden="true" className="text-titanium">
        —
      </span>
      <span className="sr-only">Not chosen yet</span>
    </>
  );
}

/**
 * Running summary of the draft with the estimated total. The estimate uses
 * the shared pricing helper; the API computes the authoritative total.
 */
export function ReservationSummary({ draft, className }: { draft: ReservationDraft; className?: string }) {
  const tier = draft.cabinTier ? CABIN_TIER_CATALOG[draft.cabinTier] : null;
  const total = draft.cabinTier ? calculateReservationTotalUsd(draft.cabinTier, draft.guestCount) : null;

  return (
    <aside aria-labelledby="reservation-summary-title" className={cx('rounded-sharp bg-hull p-6', className)}>
      <h2 id="reservation-summary-title" className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
        Your reservation
      </h2>
      <dl className="mt-5 font-mono">
        <Row label="Launch">{draft.missionDate ? formatLaunchDate(draft.missionDate) : <Pending />}</Row>
        <Row label="Return">
          {draft.missionDate ? formatLaunchDate(returnDateOf(draft.missionDate)) : <Pending />}
        </Row>
        <Row label="Cabin">{tier ? <span className="font-sans">{tier.name}</span> : <Pending />}</Row>
        <Row label="Guests">{tier ? draft.guestCount : <Pending />}</Row>
      </dl>
      <div className="mt-2 border-t border-line-strong pt-4">
        <p className="flex items-baseline justify-between gap-6">
          <span className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Estimated total</span>
          <span className="font-mono text-body-lg text-ivory tabular-nums">
            {total === null ? <Pending /> : formatUsd(total)}
          </span>
        </p>
        {tier && (
          <p className="mt-2 text-small text-titanium">
            {formatUsd(tier.basePriceUsd)} per guest × {draft.guestCount}. Confirmed on submission.
          </p>
        )}
      </div>
    </aside>
  );
}
