/*
 * ============================================================================
 *  TEMPORARY — Phase 2 design-system specimen.
 *  Delete this file in Phase 3 and render the landing page from App.tsx.
 *  Nothing else imports it.
 * ============================================================================
 */
import { useEffect, useState } from 'react';
import type { HealthCheckData } from '@veyra/shared';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { Divider } from '@/components/Divider';
import { Navigation } from '@/components/Navigation';
import { SectionHeading } from '@/components/SectionHeading';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { apiClient } from '@/lib/api-client';
import { cx } from '@/lib/cx';

const NAV_LINKS = [
  { href: '#color', label: 'Colour' },
  { href: '#type', label: 'Type' },
  { href: '#surface', label: 'Surface' },
  { href: '#motion', label: 'Motion' },
  { href: '#components', label: 'Components' },
];

/* ------------------------------------------------------------------ Colour */

const SURFACES = [
  { name: 'void', bg: 'bg-void' },
  { name: 'hull', bg: 'bg-hull' },
  { name: 'module', bg: 'bg-module' },
  { name: 'bay', bg: 'bg-bay' },
] as const;

/** Measured WCAG ratios, in SURFACES order (void, hull, module, bay). */
const TEXT_TOKENS = [
  { name: 'ivory', text: 'text-ivory', ratios: [16.36, 15.68, 14.71, 13.41] },
  { name: 'titanium', text: 'text-titanium', ratios: [8.57, 8.21, 7.7, 7.02] },
  { name: 'graphite', text: 'text-graphite', ratios: [5.37, 5.15, 4.83, 4.4] },
  { name: 'solar', text: 'text-solar', ratios: [10.14, 9.72, 9.12, 8.31] },
  { name: 'atmosphere', text: 'text-atmosphere', ratios: [8.11, 7.78, 7.3, 6.65] },
  { name: 'success', text: 'text-success', ratios: [9.71, 9.31, 8.73, 7.96] },
  { name: 'danger', text: 'text-danger', ratios: [7.76, 7.44, 6.98, 6.36] },
] as const;

const AA = 4.5;

function ColorSection() {
  return (
    <section id="color" aria-labelledby="color-title" className="py-section">
      <Container>
        <SectionHeading
          id="color-title"
          index="01"
          eyebrow="Colour"
          title="Surfaces & text"
          lede="Four surfaces step up in lightness; elevation is tone plus a hairline, never a drop shadow. Ratios are WCAG 2 contrast, measured."
        />
        <div className="mt-16 grid gap-px border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
          {SURFACES.map((surface, surfaceIndex) => (
            <div key={surface.name} className={cx('p-6 sm:p-8', surface.bg)}>
              <p className="font-mono text-eyebrow tracking-eyebrow text-titanium uppercase">
                {surface.name}
              </p>
              <ul className="mt-6 space-y-3">
                {TEXT_TOKENS.map((token) => {
                  const ratio = token.ratios[surfaceIndex] ?? 0;
                  const allowed = ratio >= AA;
                  return (
                    <li key={token.name} className="flex items-baseline justify-between gap-4">
                      <span className={cx('text-body', token.text, !allowed && 'line-through')}>
                        {token.name}
                      </span>
                      <span
                        className={cx(
                          'font-mono text-micro tabular-nums',
                          allowed ? 'text-titanium' : 'text-danger',
                        )}
                      >
                        {ratio.toFixed(2)}
                        {!allowed && ' · not allowed'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-6">
          <span className="inline-flex h-11 items-center rounded-pill bg-solar px-6 text-small font-medium text-void">
            void on solar · 10.14
          </span>
          <span className="inline-flex h-11 items-center rounded-pill bg-solar-bright px-6 text-small font-medium text-void">
            void on solar-bright · 12.02
          </span>
          <span className="inline-flex h-11 items-center rounded-pill bg-solar-soft px-6 font-mono text-micro text-solar">
            solar-soft wash
          </span>
        </div>
      </Container>
    </section>
  );
}

/* -------------------------------------------------------------- Typography */

const TYPE_SCALE = [
  { token: 'display-xl', range: '52 → 136', className: 'font-display text-display-xl', sample: 'Above the weather' },
  { token: 'display-lg', range: '40 → 96', className: 'font-display text-display-lg', sample: 'Seven days in orbit' },
  { token: 'display-md', range: '32 → 64', className: 'font-display text-display-md', sample: 'The observation deck' },
  { token: 'title', range: '22 → 32', className: 'text-title', sample: 'Cabin tier & guest count' },
  { token: 'body-lg', range: '17 → 20', className: 'text-body-lg text-titanium', sample: 'Sixteen sunrises a day, seen through a single pane of fused silica.' },
  { token: 'body', range: '16', className: 'text-body text-titanium', sample: 'Body copy for longer passages, set in Geist at a comfortable measure.' },
  { token: 'small', range: '14', className: 'text-small text-titanium', sample: 'Secondary detail and UI labels.' },
  { token: 'eyebrow', range: '12 mono', className: 'font-mono text-eyebrow tracking-eyebrow uppercase text-titanium', sample: '02 — Orbit' },
  { token: 'micro', range: '11 mono', className: 'font-mono text-micro tabular-nums text-graphite', sample: 'LAUNCH 2031-03-14 · 408 KM · 51.6° INC' },
] as const;

function TypeSection() {
  return (
    <section id="type" aria-labelledby="type-title" className="border-t border-line py-section">
      <Container>
        <SectionHeading
          id="type-title"
          index="02"
          eyebrow="Typography"
          title={
            <>
              Instrument Serif, <em className="text-titanium">Geist</em> & Geist Mono
            </>
          }
          lede="Fluid sizes from a 375px to a 1920px viewport. Display for headlines, sans for reading and UI, tabular mono for telemetry."
        />
        <dl className="mt-16 divide-y divide-line border-y border-line">
          {TYPE_SCALE.map((step) => (
            <div key={step.token} className="grid gap-3 py-8 md:grid-cols-[12rem_1fr] md:gap-10">
              <dt className="font-mono text-micro tracking-eyebrow text-graphite uppercase">
                {step.token}
                <span className="block text-titanium tabular-nums">{step.range} px</span>
              </dt>
              <dd className={cx('min-w-0 break-words text-ivory', step.className)}>{step.sample}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------ Surface & spacing */

function SurfaceSection() {
  return (
    <section id="surface" aria-labelledby="surface-title" className="border-t border-line bg-hull py-section">
      <Container>
        <SectionHeading
          id="surface-title"
          index="03"
          eyebrow="Surface"
          title="Elevation, radius, rhythm"
          lede="Raised panels step one surface lighter and add a hairline plus a single inner highlight."
        />
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          <div className="border border-line bg-hull p-8">
            <p className="font-mono text-micro tracking-eyebrow text-graphite uppercase">hull · line</p>
            <p className="mt-10 text-title">Base</p>
          </div>
          <div className="rounded-sharp border border-line bg-module p-8 shadow-raised">
            <p className="font-mono text-micro tracking-eyebrow text-graphite uppercase">module · raised</p>
            <p className="mt-10 text-title">Panel</p>
          </div>
          <div className="rounded-sharp border border-line-strong bg-bay p-8 shadow-raised">
            <p className="font-mono text-micro tracking-eyebrow text-titanium uppercase">bay · line-strong</p>
            <p className="mt-10 text-title">Active</p>
          </div>
        </div>

        <div className="mt-16 space-y-6">
          <Divider label="--spacing-gutter · 20 → 48 px" />
          <div className="h-gutter w-gutter bg-solar-soft outline outline-solar/40" aria-hidden="true" />
          <Divider label="--spacing-section · 96 → 192 px" />
          <div className="h-section w-full max-w-24 bg-solar-soft outline outline-solar/40" aria-hidden="true" />
          <Divider label="radius-sharp 2px · radius-pill" />
          <div className="flex gap-6" aria-hidden="true">
            <div className="size-16 rounded-sharp border border-line-strong bg-module" />
            <div className="h-16 w-32 rounded-pill border border-line-strong bg-module" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ Motion */

const EASINGS = [
  { token: 'ease-out-quint', className: 'ease-out-quint', use: 'Reveals' },
  { token: 'ease-cinematic', className: 'ease-cinematic', use: 'Scene transitions' },
  { token: 'ease-standard', className: 'ease-standard', use: 'Micro-interactions' },
] as const;

function MotionSection() {
  const reducedMotion = useReducedMotion();
  const [atEnd, setAtEnd] = useState(false);

  return (
    <section id="motion" aria-labelledby="motion-title" className="border-t border-line py-section">
      <Container>
        <SectionHeading
          id="motion-title"
          index="04"
          eyebrow="Motion"
          title="Slow, deliberate, no overshoot"
          lede="Durations: 160 interaction · 400 UI · 800 reveal · 1400 cinematic (ms). Below, each curve runs at the reveal duration."
        />
        <p className="mt-10 font-mono text-micro tracking-eyebrow text-atmosphere uppercase" aria-live="polite">
          prefers-reduced-motion: {reducedMotion ? 'reduce — movement is instant' : 'no-preference'}
        </p>
        <div className="mt-8 space-y-10">
          {EASINGS.map((easing) => (
            <div key={easing.token}>
              <div className="flex justify-between gap-4 font-mono text-micro tracking-eyebrow uppercase">
                <span className="text-ivory">{easing.token}</span>
                <span className="text-graphite">{easing.use}</span>
              </div>
              <div className="relative mt-4 h-3" aria-hidden="true">
                <div className="absolute inset-x-0 top-1/2 h-px bg-line-strong" />
                <div className="absolute inset-y-0 right-3 left-0">
                  <div
                    className={cx(
                      'h-full w-full transition-transform duration-(--duration-reveal)',
                      easing.className,
                      atEnd ? 'translate-x-full' : 'translate-x-0',
                    )}
                  >
                    <div className="size-3 rounded-pill bg-solar" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10">
          <Button variant="secondary" onClick={() => setAtEnd((value) => !value)}>
            {atEnd ? 'Return' : 'Run curves'}
          </Button>
        </div>
      </Container>
    </section>
  );
}

/* -------------------------------------------------------------- Components */

function ComponentsSection() {
  const [loading, setLoading] = useState(false);

  return (
    <section id="components" aria-labelledby="components-title" className="border-t border-line py-section">
      <Container>
        <SectionHeading
          id="components-title"
          index="05"
          eyebrow="Components"
          title="Core primitives"
        />

        <div className="mt-16 space-y-14">
          <div>
            <Divider label="Button · md" tone="strong" />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost link style</Button>
              <Button href="#components" variant="secondary">As link</Button>
            </div>
          </div>

          <div>
            <Divider label="Button · lg" tone="strong" />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button size="lg">Reserve a cabin</Button>
              <Button size="lg" variant="secondary">View tiers</Button>
              <Button size="lg" variant="ghost">Read the brief</Button>
            </div>
          </div>

          <div>
            <Divider label="Button · disabled & loading" tone="strong" />
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button disabled>Disabled</Button>
              <Button variant="secondary" disabled>Disabled</Button>
              <Button variant="ghost" disabled>Disabled</Button>
              <Button loading={loading} onClick={() => setLoading(true)}>
                {loading ? 'Submitting' : 'Submit (loads)'}
              </Button>
              {loading && (
                <Button variant="ghost" onClick={() => setLoading(false)}>
                  Reset
                </Button>
              )}
            </div>
          </div>

          <div>
            <Divider label="Section heading · h3 · centred" tone="strong" />
            <div className="mt-12 border border-line bg-module px-gutter py-16 shadow-raised">
              <SectionHeading
                as="h3"
                size="md"
                align="center"
                index="03"
                eyebrow="Station"
                title="A residence, not a capsule"
                lede="Eyebrow, display title and lede, with the heading level set per context."
              />
            </div>
          </div>

          <div className="space-y-8">
            <Divider label="Divider variants" tone="strong" />
            <Divider />
            <Divider label="51.6° inclination" labelPosition="center" />
            <Divider label="408 km apogee" labelPosition="end" tone="strong" />
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------ API readout */

type HealthState =
  | { status: 'loading' }
  | { status: 'ready'; data: HealthCheckData }
  | { status: 'unavailable'; message: string };

function HealthReadout() {
  const [health, setHealth] = useState<HealthState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setHealth({ status: 'loading' });

    apiClient
      .getHealth(controller.signal)
      .then((data) => setHealth({ status: 'ready', data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'API server is unreachable.';
        setHealth({ status: 'unavailable', message });
      });

    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-micro tracking-eyebrow uppercase" aria-live="polite">
      <span className="text-graphite">API /health</span>
      {health.status === 'loading' && <span className="text-titanium">Checking…</span>}
      {health.status === 'ready' && (
        <span className="text-success">
          ● Online · {health.data.service} · {health.data.environment}
        </span>
      )}
      {health.status === 'unavailable' && (
        <>
          <span className="text-danger">● Unavailable · {health.message}</span>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="min-h-11 text-ivory underline decoration-line-strong underline-offset-4 hover:decoration-ivory"
          >
            Retry
          </button>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------- Page */

export function DesignSpecimen() {
  return (
    <>
      <Navigation links={NAV_LINKS} cta={{ href: '#components', label: 'Reserve' }} />
      <main id="top">
        <Container className="pt-40 pb-section lg:pt-56">
          <SectionHeading
            as="h1"
            size="xl"
            eyebrow="Phase 2 · Temporary specimen"
            title="Instrument & Horizon"
            lede="The VEYRA ORBITAL design system: tokens and primitives. This page is replaced by the landing page in Phase 3."
          />
        </Container>
        <ColorSection />
        <TypeSection />
        <SurfaceSection />
        <MotionSection />
        <ComponentsSection />
      </main>
      <footer className="border-t border-line bg-hull">
        <Container className="flex flex-col gap-6 py-12 md:flex-row md:items-center md:justify-between">
          <p className="font-mono text-micro tracking-wordmark text-titanium uppercase">
            Veyra Orbital · Design system v0.1
          </p>
          <HealthReadout />
        </Container>
      </footer>
    </>
  );
}
