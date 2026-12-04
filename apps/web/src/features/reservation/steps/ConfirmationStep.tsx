import { CABIN_TIER_CATALOG, type ReservationRecord, type ReservationStatus } from '@veyra/shared';
import { useState, type Ref } from 'react';
import { Button } from '@/components/Button';
import { formatLaunchDate, formatUsd } from '@/lib/format';
import { returnDateOf } from '../reservation-content';

const STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDING: 'Held · awaiting concierge confirmation',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

const NEXT_STEPS = [
  {
    title: 'A call from your concierge',
    body: 'Within two working days, to walk through your window, cabin and any special requests.',
  },
  {
    title: 'Medical review',
    body: 'A private, non-invasive review with our flight surgeons, scheduled around you.',
  },
  {
    title: 'Pre-flight preparation',
    body: 'Five days of training on Earth in the weeks before launch, at your own pace.',
  },
];

type CopyState = 'idle' | 'copied' | 'failed';

function CopyReference({ code }: { code: string }) {
  const [state, setState] = useState<CopyState>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setState('copied');
    } catch {
      // Clipboard can be blocked (permissions, insecure context): say so.
      setState('failed');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Button variant="secondary" onClick={copy}>
        Copy reference
      </Button>
      <p aria-live="polite" className="text-small text-titanium">
        {state === 'copied' ? 'Copied to clipboard.' : state === 'failed' ? 'Couldn’t copy. Select the code instead.' : ''}
      </p>
    </div>
  );
}

export function ConfirmationStep({
  record,
  headingRef,
}: {
  record: ReservationRecord;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const tier = CABIN_TIER_CATALOG[record.cabinTier];
  const rows: Array<[string, string]> = [
    ['Launch', formatLaunchDate(record.missionDate)],
    ['Return', formatLaunchDate(returnDateOf(record.missionDate))],
    ['Cabin', tier.name],
    ['Guests', String(record.guestCount)],
    ['Lead guest', `${record.firstName} ${record.lastName}`],
    ['Email', record.email],
    ['Phone', record.phone],
    ['Status', STATUS_LABEL[record.status]],
  ];

  return (
    <section aria-labelledby="reservation-confirmed-title">
      <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
        <span className="text-success">Reservation received</span>
      </p>
      <h2
        id="reservation-confirmed-title"
        ref={headingRef}
        tabIndex={-1}
        className="mt-5 font-display text-display-md text-balance text-ivory outline-none"
      >
        Your window is held, {record.firstName}.
      </h2>
      <p className="mt-5 max-w-lede text-body-lg text-pretty text-titanium">
        We’ve recorded your reservation. Keep this reference: your concierge will quote it in every message.
      </p>

      <div className="mt-10 rounded-sharp border border-line-strong bg-hull p-6 sm:p-8">
        <p className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Reference</p>
        <p className="mt-3 font-mono text-title tracking-[0.08em] break-all text-solar select-all">
          {record.referenceCode}
        </p>
        <div className="mt-6">
          <CopyReference code={record.referenceCode} />
        </div>
      </div>

      <dl className="mt-10 grid gap-x-8 font-mono sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="border-t border-line py-4">
            <dt className="text-micro tracking-eyebrow text-titanium uppercase">{label}</dt>
            <dd className="mt-1 text-small text-ivory tabular-nums wrap-anywhere">{value}</dd>
          </div>
        ))}
        <div className="border-t border-line-strong py-4 sm:col-span-2">
          <dt className="text-micro tracking-eyebrow text-titanium uppercase">Total</dt>
          <dd className="mt-1 text-body-lg text-ivory tabular-nums">{formatUsd(record.totalPriceUsd)}</dd>
        </div>
      </dl>

      <h3 className="mt-14 font-display text-title text-ivory">What happens next</h3>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {NEXT_STEPS.map((step, index) => (
          <li key={step.title} className="border-t border-line pt-4">
            <p className="font-mono text-micro text-solar tabular-nums">{String(index + 1).padStart(2, '0')}</p>
            <h4 className="mt-2 text-body text-ivory">{step.title}</h4>
            <p className="mt-2 text-small text-pretty text-titanium">{step.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-14 border-t border-line pt-8">
        <Button href="/" variant="ghost">
          Return to VEYRA ORBITAL
        </Button>
      </div>
    </section>
  );
}
