import { MISSION_LAUNCH_DATES } from '@veyra/shared';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { reserveHref } from '@/features/reservation/reserve-link';
import { formatLaunchDate } from '@/lib/format';
import { HeroOrbBackdrop } from './hero-orb/HeroOrbBackdrop';

const TELEMETRY = [
  { label: 'Altitude', value: '408 km' },
  { label: 'Orbital period', value: '92 min' },
  { label: 'Sunrises a day', value: '16' },
  { label: 'First launch', value: formatLaunchDate(MISSION_LAUNCH_DATES[0]) },
];

/** Staggered entrance delays, in ms. */
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[max(100dvh,40rem)] flex-col overflow-hidden"
    >
      <HeroOrbBackdrop />

      <Container size="wide" className="flex flex-1 flex-col justify-start pt-32 sm:pt-40 lg:pt-48">
        <p
          className="motion-safe:animate-rise font-mono text-eyebrow tracking-eyebrow text-titanium uppercase"
          style={delay(100)}
        >
          Private orbital residence · Inaugural season 2031
        </p>

        <h1
          id="hero-title"
          className="mt-6 max-w-[14ch] motion-safe:animate-rise font-display text-display-xl text-balance text-ivory"
          style={delay(200)}
        >
          Seven days <em className="text-titanium">above</em> the world.
        </h1>

        <p
          className="mt-8 max-w-lede motion-safe:animate-rise text-body-lg text-pretty text-titanium"
          style={delay(350)}
        >
          VEYRA ORBITAL is a private station 408 km up. A handful of guests at a time, sixteen
          sunrises a day, and nothing on the schedule you didn’t choose.
        </p>

        <div
          className="mt-10 flex motion-safe:animate-rise flex-wrap items-center gap-x-8 gap-y-4"
          style={delay(500)}
        >
          <Button href={reserveHref()} size="lg">
            Reserve a 2031 window
          </Button>
          <Button href="#missions" variant="ghost" size="lg">
            Compare mission tiers
          </Button>
        </div>
      </Container>

      {/* The orb fades to void behind the telemetry so its small labels
          always sit on a solid surface, whatever the horizon does. */}
      <div className="bg-linear-to-t from-void from-75% to-transparent">
        <Container size="wide" className="pt-16 pb-8">
          <dl
            className="grid motion-safe:animate-rise grid-cols-2 gap-x-6 gap-y-6 border-t border-line pt-6 md:grid-cols-4"
            style={delay(700)}
          >
            {TELEMETRY.map((item) => (
              <div key={item.label}>
                <dt className="font-mono text-micro tracking-eyebrow text-titanium uppercase">
                  {item.label}
                </dt>
                <dd className="mt-2 font-mono text-small text-ivory tabular-nums">{item.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </div>
    </section>
  );
}
