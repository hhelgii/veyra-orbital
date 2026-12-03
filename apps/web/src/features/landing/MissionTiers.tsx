import { CABIN_TIERS, CABIN_TIER_CATALOG, MISSION_LAUNCH_DATES } from '@veyra/shared';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { SectionHeading } from '@/components/SectionHeading';
import { reserveHref } from '@/features/reservation/reserve-link';
import { formatLaunchDate, formatUsd } from '@/lib/format';
import { TIER_PRESENTATION } from './tier-content';

export function MissionTiers() {
  return (
    <section id="missions" aria-labelledby="missions-title" className="border-t border-line py-section">
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <SectionHeading
            id="missions-title"
            eyebrow="Mission tiers"
            title="Three ways to stay aloft."
            lede="Every mission is seven days, on the same launch, with the same crew. What changes is the space you return to after each orbit."
            className="lg:col-span-8"
          />
          <div className="lg:col-span-4">
            <p className="font-mono text-micro tracking-eyebrow text-titanium uppercase">
              2031 launch windows
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-small text-ivory tabular-nums">
              {MISSION_LAUNCH_DATES.map((date) => (
                <li key={date}>
                  <time dateTime={date}>{formatLaunchDate(date)}</time>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ol className="mt-16 grid border-t border-line lg:mt-24 lg:grid-cols-3">
          {CABIN_TIERS.map((tierId, index) => {
            const tier = CABIN_TIER_CATALOG[tierId];
            const copy = TIER_PRESENTATION[tierId];
            const titleId = `tier-${tierId.toLowerCase()}-title`;

            return (
              <li
                key={tierId}
                className="group/tier relative flex border-b border-line py-12 lg:border-b-0 lg:border-l lg:px-10 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
              >
                {/* Solar rule drawn along the top edge on hover / keyboard focus. */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-solar transition-transform duration-(--duration-reveal) ease-out-quint group-focus-within/tier:scale-x-100 group-hover/tier:scale-x-100 lg:left-10 lg:group-first/tier:left-0"
                />
                <article aria-labelledby={titleId} className="flex w-full flex-col">
                  <p className="flex items-center gap-3 font-mono text-eyebrow tracking-eyebrow uppercase">
                    <span className="text-solar tabular-nums">0{index + 1}</span>
                    <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
                    <span className="text-titanium">{tierId}</span>
                  </p>

                  <h3 id={titleId} className="mt-6 font-display text-display-md text-ivory">
                    {tier.name}
                  </h3>
                  <p className="mt-4 max-w-[34ch] text-body text-pretty text-titanium lg:min-h-[3lh]">
                    {copy.tagline}
                  </p>

                  <dl className="mt-10 divide-y divide-line border-y border-line font-mono text-small">
                    {[
                      ['Living space', copy.livingSpace],
                      ['Window', copy.window],
                      ['Guests', `Up to ${tier.maxGuests}`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-baseline justify-between gap-4 py-3">
                        <dt className="text-titanium">{label}</dt>
                        <dd className="text-right text-ivory tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-8 space-y-2 text-small text-titanium">
                    {copy.highlights.map((highlight) => (
                      <li key={highlight} className="flex gap-3">
                        <span aria-hidden="true" className="mt-[0.7em] h-px w-3 shrink-0 bg-solar" />
                        {highlight}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-10">
                    <p className="font-mono text-micro tracking-eyebrow text-titanium uppercase">From</p>
                    <p className="mt-1 flex items-baseline gap-2">
                      <span className="text-title text-ivory tabular-nums">{formatUsd(tier.basePriceUsd)}</span>
                      <span className="text-small text-titanium">per guest</span>
                    </p>
                    <Button
                      href={reserveHref(tierId)}
                      variant="secondary"
                      className="mt-6 w-full"
                    >
                      Reserve {tier.name}
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
