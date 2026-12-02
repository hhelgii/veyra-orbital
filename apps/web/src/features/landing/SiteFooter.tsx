import { MISSION_LAUNCH_DATES } from '@veyra/shared';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { reserveHref } from '@/features/reservation/reserve-link';
import { formatLaunchDate } from '@/lib/format';
import { LANDING_NAV_LINKS } from './nav-links';

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-hull">
      <Container className="pt-section pb-10">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
              Inaugural season
            </p>
            <h2 className="mt-6 font-display text-display-lg text-balance text-ivory">
              Four launch windows. One week each.
            </h2>
            <Button href={reserveHref()} size="lg" className="mt-10">
              Reserve a launch window
            </Button>
          </div>

          <div className="lg:col-span-4 lg:col-start-9">
            <p className="font-mono text-micro tracking-eyebrow text-titanium uppercase">
              2031 schedule
            </p>
            <ol className="mt-4 divide-y divide-line border-y border-line font-mono text-small">
              {MISSION_LAUNCH_DATES.map((date, index) => (
                <li key={date} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-titanium tabular-nums">Window 0{index + 1}</span>
                  <time dateTime={date} className="text-ivory tabular-nums">
                    {formatLaunchDate(date)}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-section flex flex-col gap-8 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
          <a
            href="#top"
            className="flex min-h-11 items-center font-mono text-small tracking-wordmark text-ivory uppercase"
          >
            Veyra<span className="ml-[0.6em] text-titanium">Orbital</span>
          </a>

          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8">
              {[...LANDING_NAV_LINKS, { href: reserveHref(), label: 'Reserve' }].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="flex min-h-11 items-center text-small text-titanium transition-colors duration-(--duration-interaction) ease-standard hover:text-ivory"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-6 max-w-copy text-small text-titanium">
          © 2026 VEYRA ORBITAL. A concept project: VEYRA ORBITAL is a fictional company and no
          flights are sold.
        </p>
      </Container>
    </footer>
  );
}
